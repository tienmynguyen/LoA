import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { Monster } from './Monster.js';
import { EntityBuilder } from '../core/EntityBuilder.js';

/**
 * JungleCampManager
 *
 * Defines all neutral jungle camps on the map.
 * Each camp has:
 *   - A spawn position (Vector3)
 *   - A trigger sphere radius (players/minions entering this wake the camp)
 *   - One or more Monster entities
 *   - A respawn timer (monsters re-appear after being killed)
 *
 * The manager performs trigger-zone tests each tick and invokes
 * monster.provoke() when a threat enters the aggro sphere.
 *
 * Usage:
 *   const jcm = new JungleCampManager({ scene, world, entityManager, ... })
 *   jcm.build();          // create all camps
 *   jcm.update(dt, playerPositions);   // call every fixed tick
 */
export class JungleCampManager {
    constructor(config = {}) {
        this.scene         = config.scene;
        this.world         = config.world;
        this.entityManager = config.entityManager;

        this.pathfinder = config.pathfinder ?? null;
        this.navZoneId  = config.navZoneId  ?? null;

        // Called when a monster spawns (for HP-bar etc.)
        this.onSpawnMonster = config.onSpawnMonster ?? null;

        // Camp definitions built in build()
        this._camps = [];

        this._campCounter = 0;
    }

    /**
     * Instantiate all camps and their monsters.
     * Call once after the scene is ready.
     */
    build() {
        const defs = this._campDefinitions();
        for (const def of defs) {
            this._buildCamp(def);
        }
        console.log(`🌲 [JungleCampManager] ${this._camps.length} camps built.`);
    }

    /**
     * Fixed-tick update.
     * @param {number} dt
     * @param {BaseEntity[]} playerEntities - array of friendly entities (heroes / blue minions)
     *   that can trigger camps or be chased.
     */
    update(dt, playerEntities) {
        for (const camp of this._camps) {
            // Respawn countdown
            if (camp.respawning) {
                camp.respawnTimer -= dt;
                if (camp.respawnTimer <= 0) {
                    camp.respawning = false;
                    this._respawnCamp(camp);
                }
                continue;
            }

            // Monster AI ticks
            for (const monster of camp.monsters) {
                if (!monster.isDead) {
                    monster.update(dt);
                }
            }

            // Trigger zone check — wake IDLE monsters when a player enters radius
            for (const monster of camp.monsters) {
                if (monster.isDead || monster.aiState !== Monster.STATE.IDLE) continue;

                const mPos = monster._getPosition();
                if (!mPos) continue;

                for (const pe of playerEntities) {
                    if (pe.isDead) continue;
                    const pePos = pe._getPosition?.() ?? pe.body?.position ?? pe.mesh?.position;
                    if (!pePos) continue;

                    const dx = pePos.x - mPos.x;
                    const dz = pePos.z - mPos.z;
                    const dist = Math.sqrt(dx * dx + dz * dz);

                    if (dist <= camp.triggerRadius) {
                        monster.provoke(pe);
                        break; // one provoke per frame per monster is enough
                    }
                }
            }

            // Check if all monsters dead → start respawn
            const allDead = camp.monsters.every(m => m.isDead);
            if (allDead && !camp.respawning && camp.monsters.length > 0) {
                camp.respawning   = true;
                camp.respawnTimer = camp.respawnTime;
                console.log(`💀 [Camp ${camp.id}] All monsters dead. Respawning in ${camp.respawnTime}s`);
                // Remove dead meshes from scene via entity manager (consistent ownership)
                for (const m of camp.monsters) {
                    this.entityManager.removeEntity(m.id);
                }
                camp.monsters = [];
            }
        }
    }

    /** Run monster executeAI for all active camps */
    executeAI(entityManager) {
        for (const camp of this._camps) {
            for (const monster of camp.monsters) {
                if (!monster.isDead) {
                    monster.executeAI(entityManager);
                }
            }
        }
    }

    // ── Camp Definitions ─────────────────────────────────────────────────────

    _campDefinitions() {
        return [
            // ── Blue side jungle ────────────────────────────────────────────
            {
                id:            'blue_sentinel',
                label:         'Blue Sentinel',
                spawnPos:      new THREE.Vector3(-21, 0, 14),
                triggerRadius: 6,
                respawnTime:   90,
                monsters: [
                    {
                        role:    'buff',
                        color:   '#2563eb',
                        radius:  0.7,
                        height:  1.8,
                        stats: { baseHp: 1400, baseAd: 55, baseArmor: 20, baseMoveSpeed: 280 },
                        goldReward: 120, xpReward: 150, leashRange: 9,
                    },
                    {
                        role:    'small',
                        color:   '#60a5fa',
                        radius:  0.45,
                        height:  1.1,
                        stats: { baseHp: 400, baseAd: 22, baseArmor: 10, baseMoveSpeed: 310 },
                        goldReward: 30, xpReward: 40, leashRange: 9,
                        offset: { x: 1.2, z: 0.5 },
                    },
                ],
            },
            {
                id:            'gromp_blue',
                label:         'Gromp',
                spawnPos:      new THREE.Vector3(-21, 0, 20),
                triggerRadius: 6,
                respawnTime:   90,
                monsters: [
                    {
                        role:    'solo',
                        color:   '#16a34a',
                        radius:  0.75,
                        height:  1.9,
                        stats: { baseHp: 1600, baseAd: 60, baseArmor: 18, baseMoveSpeed: 260 },
                        goldReward: 90, xpReward: 120, leashRange: 8,
                    },
                ],
            },
            {
                id:            'raptors_blue',
                label:         'Raptors',
                spawnPos:      new THREE.Vector3(21, 0, 16),
                triggerRadius: 6,
                respawnTime:   60,
                monsters: [
                    {
                        role:    'leader',
                        color:   '#dc2626',
                        radius:  0.55,
                        height:  1.4,
                        stats: { baseHp: 900, baseAd: 40, baseArmor: 12, baseMoveSpeed: 340 },
                        goldReward: 55, xpReward: 70, leashRange: 10,
                    },
                    { role:'pack', color:'#f87171', radius:0.35, height:0.9, stats:{baseHp:240,baseAd:15,baseArmor:8,baseMoveSpeed:360}, goldReward:15, xpReward:20, leashRange:10, offset:{x: 1.0,z: 0.5} },
                    { role:'pack', color:'#f87171', radius:0.35, height:0.9, stats:{baseHp:240,baseAd:15,baseArmor:8,baseMoveSpeed:360}, goldReward:15, xpReward:20, leashRange:10, offset:{x:-1.0,z: 0.5} },
                ],
            },
            // ── Red side jungle ─────────────────────────────────────────────
            {
                id:            'red_brambleback',
                label:         'Red Brambleback',
                spawnPos:      new THREE.Vector3(21, 0, -14),
                triggerRadius: 6,
                respawnTime:   90,
                monsters: [
                    {
                        role:    'buff',
                        color:   '#991b1b',
                        radius:  0.7,
                        height:  1.8,
                        stats: { baseHp: 1400, baseAd: 60, baseArmor: 20, baseMoveSpeed: 270 },
                        goldReward: 120, xpReward: 150, leashRange: 9,
                    },
                    {
                        role:    'small',
                        color:   '#f97316',
                        radius:  0.45,
                        height:  1.1,
                        stats: { baseHp: 400, baseAd: 22, baseArmor: 10, baseMoveSpeed: 310 },
                        goldReward: 30, xpReward: 40, leashRange: 9,
                        offset: { x: -1.2, z: -0.5 },
                    },
                ],
            },
            {
                id:            'gromp_red',
                label:         'Red Gromp',
                spawnPos:      new THREE.Vector3(21, 0, -20),
                triggerRadius: 6,
                respawnTime:   90,
                monsters: [
                    {
                        role:    'solo',
                        color:   '#16a34a',
                        radius:  0.75,
                        height:  1.9,
                        stats: { baseHp: 1600, baseAd: 60, baseArmor: 18, baseMoveSpeed: 260 },
                        goldReward: 90, xpReward: 120, leashRange: 8,
                    },
                ],
            },
            {
                id:            'wolves_red',
                label:         'Ancient Wolves',
                spawnPos:      new THREE.Vector3(-21, 0, -16),
                triggerRadius: 6,
                respawnTime:   75,
                monsters: [
                    { role:'alpha', color:'#7c3aed', radius:0.55, height:1.4, stats:{baseHp:850,baseAd:48,baseArmor:14,baseMoveSpeed:335}, goldReward:60, xpReward:80, leashRange:10 },
                    { role:'wolf',  color:'#a78bfa', radius:0.38, height:1.0, stats:{baseHp:300,baseAd:20,baseArmor:9, baseMoveSpeed:350}, goldReward:20, xpReward:28, leashRange:10, offset:{x:1.0,z:0.5} },
                    { role:'wolf',  color:'#a78bfa', radius:0.38, height:1.0, stats:{baseHp:300,baseAd:20,baseArmor:9, baseMoveSpeed:350}, goldReward:20, xpReward:28, leashRange:10, offset:{x:-1.0,z:0.5} },
                ],
            },
        ];
    }

    // ── Build Helpers ─────────────────────────────────────────────────────────

    _buildCamp(def) {
        const camp = {
            id:            def.id,
            label:         def.label,
            spawnPos:      def.spawnPos,
            triggerRadius: def.triggerRadius,
            respawnTime:   def.respawnTime,
            monsters:      [],
            respawning:    false,
            respawnTimer:  0,
            _def:          def,   // keep original def for respawning
        };

        // Build trigger zone visual (glowing holographic neon ring)
        const ringColorHex = def.id.includes('red') ? 0xff3366 : 0x00f0ff;

        const cyberGroup = new THREE.Group();
        cyberGroup.position.copy(def.spawnPos);

        // 1. Faint inner circle representing the zone
        const innerGeo = new THREE.CircleGeometry(def.triggerRadius, 32);
        innerGeo.rotateX(-Math.PI / 2);
        const innerMat = new THREE.MeshBasicMaterial({
            color: ringColorHex,
            transparent: true,
            opacity: 0.04, // very faint inner color
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const innerMesh = new THREE.Mesh(innerGeo, innerMat);
        innerMesh.position.set(0, 0.015, 0); // local offset relative to group
        cyberGroup.add(innerMesh);

        // 2. Bright neon outer ring
        const outerGeo = new THREE.RingGeometry(def.triggerRadius - 0.15, def.triggerRadius, 64, 1);
        outerGeo.rotateX(-Math.PI / 2);
        const outerMat = new THREE.MeshBasicMaterial({
            color: ringColorHex,
            transparent: true,
            opacity: 0.75, // strong outer ring opacity
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const outerMesh = new THREE.Mesh(outerGeo, outerMat);
        outerMesh.position.set(0, 0.02, 0); // local offset relative to group
        cyberGroup.add(outerMesh);

        this.scene.add(cyberGroup); // Add the group to the scene
        camp.triggerRing = cyberGroup;

        // Spawn camp label in 3D space
        camp.monsters = this._spawnMonsters(def);
        this._camps.push(camp);
    }

    _spawnMonsters(def) {
        const monsters = [];

        for (const md of def.monsters) {
            this._campCounter++;
            const id    = `monster_${def.id}_${this._campCounter}`;
            const label = `${def.label}`;

            const offset = md.offset ?? { x: 0, z: 0 };
            const pos    = {
                x: def.spawnPos.x + offset.x,
                y: 0,
                z: def.spawnPos.z + (offset.z ?? 0),
            };

            const { mesh, body } = this._buildMonsterMesh(def.id, md.role, md.color, md.radius, md.height, pos);

            const monster = new Monster(id, label, {
                mesh,
                body,
                spawnPosition: pos,
                leashRange:    md.leashRange ?? 10,
                aggroRange:    5,
                attackRange:   md.radius + 0.8,
                entityRadius:  md.radius,
                goldReward:    md.goldReward,
                xpReward:      md.xpReward,
                statsConfig:   md.stats,
            });

            monster.pathfinder = this.pathfinder;
            monster.navZoneId  = this.navZoneId;

            mesh.traverse(child => {
                if (child.isMesh) child.userData.entityId = monster.id;
            });

            this.entityManager.addEntity(monster); // EntityManager adds mesh to scene AND body to world

            if (this.onSpawnMonster) this.onSpawnMonster(monster);

            monsters.push(monster);
        }

        return monsters;
    }

    _respawnCamp(camp) {
        console.log(`🌱 [Camp ${camp.id}] Respawning monsters.`);
        camp.monsters = this._spawnMonsters(camp._def);
    }

    _buildMonsterMesh(campId, role, color, radius, height, pos) {
        const group = EntityBuilder.createJungleMonster(campId, role, color);

        // Pre-sync mesh position to spawn location
        group.position.set(pos.x, pos.y, pos.z);
        // NOTE: Do NOT call this.scene.add(group) — EntityManager.addEntity() handles it

        const body = new CANNON.Body({
            mass:           80,
            shape:          new CANNON.Cylinder(radius, radius, height, 10),
            linearDamping:  0.9,
            angularDamping: 1.0,
            fixedRotation:  true,
        });
        body.collisionFilterGroup = 32; // COLLISION_GROUP_MONSTER
        body.position.set(pos.x, pos.y + height / 2, pos.z);

        return { mesh: group, body };
    }
}
