import { Structure } from './Structure.js';
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { Minion } from './Minion.js';
import { BALANCING_CONFIG } from '../core/balancingConfig.js';
import { EntityBuilder } from '../core/EntityBuilder.js';

export class Nexus extends Structure {
    constructor(id, name, config = {}) {
        config.entityType = 'NEXUS';
        super(id, name, config);

        this.spawnInterval = config.spawnInterval || 30; // seconds
        this.spawnTimer = config.firstSpawnDelay || 5;
        this.minionCount = config.minionCount || 3;
        this.laneWaypoints = config.laneWaypoints || [];
        this.spawnOffset = config.spawnOffset || new THREE.Vector3(0, 0, 0);

        this.pathfinder = config.pathfinder;
        this.navZoneId = config.navZoneId;
        this.onSpawnMinion = config.onSpawnMinion;
        this.onNexusDestroyed = config.onNexusDestroyed; // Callback when Nexus dies

        this._minionCounter = 0;
    }

    update(dt) {
        if (this.isDead) return;
        super.update(dt);

        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
            this.spawnTimer = this.spawnInterval;
            this.spawnMinionWave();
        }
    }

    spawnMinionWave() {
        const isBlue = this.team === 'BLUE';
        const color = isBlue ? '#60a5fa' : '#ef4444';
        const teamCls = isBlue ? 'blue-team' : 'red-team';

        const myPos = this.mesh.position;
        const spawnPos = new THREE.Vector3().copy(myPos).add(this.spawnOffset);

        for (let i = 0; i < this.minionCount; i++) {
            this._minionCounter++;
            const id = `minion_${this.team.toLowerCase()}_nexus_${this._minionCounter}`;
            const name = `${this.team} Minion ${this._minionCounter}`;

            // Stagger position
            const offsetX = (i - 1) * 1.0;
            const pos = { x: spawnPos.x + offsetX, y: 0, z: spawnPos.z };

            const { mesh, body } = this._buildCapsule(color, pos);

            const isRanged = (i >= 2);
            const minionType = isRanged ? 'ranged' : 'melee';
            const mConfig = BALANCING_CONFIG.minions[minionType];

            const minion = new Minion(id, name, {
                team: this.team,
                mesh,
                body,
                statsConfig: {
                    baseHp: mConfig.baseHp,
                    baseAd: mConfig.baseAd,
                    baseArmor: mConfig.baseArmor,
                    baseMoveSpeed: mConfig.baseMoveSpeed,
                },
                entityRadius: mConfig.entityRadius,
                attackRange: mConfig.attackRange,
                aggroRange: mConfig.aggroRange,
            });

            minion.pathfinder = this.pathfinder;
            minion.navZoneId = this.navZoneId;
            minion.goldReward = mConfig.goldReward;
            minion.xpReward = mConfig.xpReward;

            mesh.traverse(child => {
                if (child.isMesh) child.userData.entityId = minion.id;
            });

            this.entityManager.addEntity(minion); // EntityManager adds mesh to scene AND body to world

            // Set waypoints path
            minion.setLanePath(this.laneWaypoints.map(v => ({ x: v.x, y: 0, z: v.z })));

            if (this.onSpawnMinion) {
                this.onSpawnMinion(minion, this.team, teamCls);
            }
        }
    }

    _buildCapsule(color, pos) {
        const radius = 0.35;
        const height = 1.1;
        const group = EntityBuilder.createMinion(this.team, color);

        // Pre-sync position so mesh renders at spawn location
        group.position.set(pos.x, pos.y, pos.z);

        const body = new CANNON.Body({
            mass: 40,
            shape: new CANNON.Cylinder(radius, radius, height, 12),
            linearDamping: 0.9,
            angularDamping: 1.0,
            fixedRotation: true,
        });
        body.collisionFilterGroup = 8; // COLLISION_GROUP_MINION
        body.collisionFilterMask = ~16; // Collides with everything EXCEPT COLLISION_GROUP_STRUCTURE (16)
        body.position.set(pos.x, pos.y + height / 2, pos.z);

        return { mesh: group, body };
    }

    die(killer = null) {
        if (this.isDead) return;
        super.die(killer);

        console.log(`📢 [Nexus destroyed!] Team ${this.team}'s Nexus falls!`);

        if (this.onNexusDestroyed) {
            this.onNexusDestroyed(this.team);
        }
    }
}
