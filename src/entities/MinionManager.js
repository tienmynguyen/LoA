import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { Minion } from './Minion.js';
import { BALANCING_CONFIG } from '../core/balancingConfig.js';
import { EntityBuilder } from '../core/EntityBuilder.js';

/**
 * MinionManager
 *
 * Handles periodic lane-wave spawning for both teams.
 * Configurable waypoints define the routes minions follow from their base
 * to the enemy base.
 *
 * Usage:
 *   const mm = new MinionManager({ scene, world, entityManager, pathfinder, navZoneId, ... })
 *   mm.start();                  // begin wave timer
 *   mm.update(dt);               // call every fixed tick
 *   mm.registerHpBar(entity);    // optional – inject from outside
 */
export class MinionManager {
    constructor(config = {}) {
        this.scene         = config.scene;
        this.world         = config.world;
        this.entityManager = config.entityManager;

        // NavMesh (optional)
        this.pathfinder = config.pathfinder ?? null;
        this.navZoneId  = config.navZoneId  ?? null;

        // Wave timing
        this.waveInterval  = config.waveInterval  ?? 30;   // seconds between waves
        this.waveTimer     = config.firstWaveDelay ?? 5;    // delay before first wave
        this.minionPerWave = config.minionPerWave  ?? 3;

        // Callbacks
        this.onSpawnMinion = config.onSpawnMinion ?? null; // (minion, team) => void

        // ── Lane definitions ──────────────────────────────────────────────────
        //  Blue base: z = +28   Red base: z = -28
        //  A single mid-lane path runs from z+28 → z-28 with a gentle S-curve.
        //  You can add more lanes (top/bot) here.
        this.lanes = config.lanes ?? [
            {
                id: 'mid',
                blue: [   // Blue minions walk toward Red (z decreasing)
                    new THREE.Vector3(-1,  0,  26),
                    new THREE.Vector3(-1,  0,  14),
                    new THREE.Vector3( 0,  0,   0),
                    new THREE.Vector3( 1,  0, -14),
                    new THREE.Vector3( 1,  0, -26),
                ],
                red: [    // Red minions walk toward Blue (z increasing)
                    new THREE.Vector3( 1,  0, -26),
                    new THREE.Vector3( 1,  0, -14),
                    new THREE.Vector3( 0,  0,   0),
                    new THREE.Vector3(-1,  0,  14),
                    new THREE.Vector3(-1,  0,  26),
                ],
                blueSpawn: new THREE.Vector3(-1, 0,  28),
                redSpawn:  new THREE.Vector3( 1, 0, -28),
            }
        ];

        this._minionCounter = 0;
        this._active        = false;
    }

    /** Start the wave timer */
    start() {
        this._active = true;
        console.log(`🪖 [MinionManager] Wave system started. First wave in ${this.waveTimer}s.`);
    }

    stop() { this._active = false; }

    /**
     * Called every fixed physics tick.
     * @param {number} dt seconds
     */
    update(dt) {
        if (!this._active) return;

        this.waveTimer -= dt;
        if (this.waveTimer <= 0) {
            this.waveTimer = this.waveInterval;
            this._spawnWave();
        }
    }

    // ── Private ───────────────────────────────────────────────────────────────

    _spawnWave() {
        for (const lane of this.lanes) {
            this._spawnLaneGroup('BLUE', lane);
            this._spawnLaneGroup('RED',  lane);
        }
        console.log(`🌊 [MinionManager] Wave spawned across ${this.lanes.length} lane(s).`);
    }

    _spawnLaneGroup(team, lane) {
        const isBlue  = team === 'BLUE';
        const spawn   = isBlue ? lane.blueSpawn : lane.redSpawn;
        const waypts  = isBlue ? lane.blue      : lane.red;
        const color   = isBlue ? '#60a5fa'      : '#ef4444';
        const teamCls = isBlue ? 'blue-team'    : 'red-team';

        for (let i = 0; i < this.minionPerWave; i++) {
            this._minionCounter++;
            const id   = `minion_${team.toLowerCase()}_${this._minionCounter}`;
            const name = `${team} Minion ${this._minionCounter}`;

            // Stagger each minion slightly in the lane
            const offsetX = (i - 1) * 1.0;
            const pos     = { x: spawn.x + offsetX, y: 0, z: spawn.z };

            const { mesh, body } = this._buildCapsule(team, color, pos);

            // Dynamically assign melee vs ranged based on wave index
            const isRanged = (i >= 2); // Third minion is ranged
            const minionType = isRanged ? 'ranged' : 'melee';
            const mConfig = BALANCING_CONFIG.minions[minionType];

            const minion = new Minion(id, name, {
                team,
                mesh,
                body,
                statsConfig: {
                    baseHp:        mConfig.baseHp,
                    baseAd:        mConfig.baseAd,
                    baseArmor:     mConfig.baseArmor,
                    baseMoveSpeed: mConfig.baseMoveSpeed,
                },
                entityRadius: mConfig.entityRadius,
                attackRange:  mConfig.attackRange,
                aggroRange:   mConfig.aggroRange,
            });

            // Wire NavMesh
            minion.pathfinder = this.pathfinder;
            minion.navZoneId  = this.navZoneId;

            // Assign death reward
            minion.goldReward = mConfig.goldReward;
            minion.xpReward   = mConfig.xpReward;

            // Tag mesh for raycasting
            mesh.traverse(child => {
                if (child.isMesh) child.userData.entityId = minion.id;
            });

            this.entityManager.addEntity(minion); // Automatically adds body to physicsWorld


            // Set route
            minion.setLanePath(waypts.map(v => ({ x: v.x, y: 0, z: v.z })));

            // Fire external callback (for HP-bar registration etc.)
            if (this.onSpawnMinion) this.onSpawnMinion(minion, team, teamCls);
        }
    }

    _buildCapsule(team, color, pos) {
        const radius = 0.35;
        const height = 1.1;

        const group = EntityBuilder.createMinion(team, color);
        this.scene.add(group);

        // Physics
        const body = new CANNON.Body({
            mass:          40,
            shape:         new CANNON.Cylinder(radius, radius, height, 12),
            linearDamping: 0.9,
            angularDamping:1.0,
            fixedRotation: true,
        });
        body.collisionFilterGroup = 8; // COLLISION_GROUP_MINION
        body.collisionFilterMask = ~16; // Collides with everything EXCEPT COLLISION_GROUP_STRUCTURE (16)
        body.position.set(pos.x, pos.y + height / 2, pos.z);

        return { mesh: group, body };
    }
}
