import * as THREE from 'three';
import { BaseEntity } from './BaseEntity.js';
import { Selector, Sequence, Action, Condition, BT_STATUS } from '../core/BehaviorTree.js';

/**
 * Monster Class — Neutral Jungle Creep
 * Powered by a modular Behavior Tree.
 */
export class Monster extends BaseEntity {
    static STATE = Object.freeze({ IDLE: 'IDLE', CHASE: 'CHASE', RETREAT: 'RETREAT' });

    constructor(id, name, config = {}) {
        config.entityType = 'MONSTER';
        config.team       = 'NEUTRAL';
        super(id, name, config);

        // ── Spawn anchor ─────────────────────────────────────────────────────
        const sp = config.spawnPosition ?? { x: 0, y: 0, z: 0 };
        this.spawnPosition = new THREE.Vector3(sp.x, sp.y, sp.z);

        // ── Behaviour params ─────────────────────────────────────────────────
        this.leashRange   = config.leashRange   ?? 10.0;
        this.aggroRange   = config.aggroRange   ?? 6.0;
        this.attackRange  = config.attackRange  ?? 1.5;
        this.entityRadius = config.entityRadius ?? 0.5;

        // ── Reward ────────────────────────────────────────────────────────────
        this.goldReward   = config.goldReward ?? 60;
        this.xpReward     = config.xpReward   ?? 80;

        // ── Internal ─────────────────────────────────────────────────────────
        this.aiState      = Monster.STATE.IDLE;
        this.aggroTarget  = null;
        this.attackTimer  = 0;
        this.aiTickInterval = 0.25;
        this.aiTimer      = Math.random() * this.aiTickInterval;

        // Retreat HP regen rate (per second, much faster than passive regen)
        this.retreatHealRate = (config.retreatHealRate ?? 0.15) * this.state.maxHp;

        // NavMesh references (set externally)
        this.pathfinder = null;
        this.navZoneId  = null;

        // Compile Behavior Tree
        this._buildBehaviorTree();
    }

    _buildBehaviorTree() {
        this.behaviorTree = new Selector([
            // Branch 1: Flee/Retreat (Condition: low hp < 15% OR distance from spawn exceeds leash range OR already retreating)
            new Sequence([
                new Condition((blackboard) => {
                    const self = blackboard.self;
                    const myPos = self._getPosition();
                    if (!myPos) return false;

                    const distFromSpawn = self._flatDist(myPos, self.spawnPosition);
                    const isLowHp = self.state.currentHp / self.state.maxHp < 0.15;
                    const isLeashed = distFromSpawn > self.leashRange;

                    return isLowHp || isLeashed || self.aiState === Monster.STATE.RETREAT;
                }),
                new Action((blackboard) => {
                    const self = blackboard.self;
                    const myPos = self._getPosition();
                    if (!myPos) return BT_STATUS.FAILURE;

                    const distFromSpawn = self._flatDist(myPos, self.spawnPosition);
                    if (distFromSpawn < 0.5) {
                        // Arrived at spawn base: drop aggro, heal completely, turn IDLE
                        self.navPath = [];
                        if (self.body) {
                            self.body.velocity.set(0, 0, 0);
                        }
                        self.state.modifyHp(self.state.maxHp);
                        self.aggroTarget = null;
                        self.aiState = Monster.STATE.IDLE;
                        return BT_STATUS.SUCCESS;
                    } else {
                        // In retreat flight
                        self.aiState = Monster.STATE.RETREAT;
                        self._navigateTo(myPos, self.spawnPosition);
                        return BT_STATUS.RUNNING;
                    }
                })
            ]),

            // Branch 2: Stop and Attack in range
            new Sequence([
                new Condition((blackboard) => {
                    const self = blackboard.self;
                    return self.aggroTarget && !self.aggroTarget.isDead;
                }),
                new Condition((blackboard) => {
                    const self = blackboard.self;
                    const myPos = self._getPosition();
                    const tPos = self._entityPos(self.aggroTarget);
                    if (!myPos || !tPos) return false;

                    const dist = self._flatDist(myPos, tPos);
                    const attackThreshold = self.attackRange + self.entityRadius + (self.aggroTarget.entityRadius ?? 0.5);
                    return dist <= attackThreshold;
                }),
                new Action((blackboard) => {
                    const self = blackboard.self;
                    const myPos = self._getPosition();
                    const tPos = self._entityPos(self.aggroTarget);
                    if (self.body && myPos && tPos) {
                        self.navPath = [];
                        self.body.velocity.set(0, 0, 0);
                        self._setBodyRotationY(Math.atan2(-(tPos.x - myPos.x), -(tPos.z - myPos.z)));
                    }
                    if (self.attackTimer <= 0) {
                        self._swing(self.aggroTarget);
                    }
                    return BT_STATUS.SUCCESS;
                })
            ]),

            // Branch 3: Chase target
            new Sequence([
                new Condition((blackboard) => {
                    const self = blackboard.self;
                    return self.aggroTarget && !self.aggroTarget.isDead;
                }),
                new Action((blackboard) => {
                    const self = blackboard.self;
                    const myPos = self._getPosition();
                    const tPos = self._entityPos(self.aggroTarget);
                    if (!myPos || !tPos) return BT_STATUS.FAILURE;

                    self.aiState = Monster.STATE.CHASE;
                    self._navigateTo(myPos, tPos);
                    return BT_STATUS.RUNNING;
                })
            ]),

            // Branch 4: Fallback to Idle/Patrol at camp center
            new Action((blackboard) => {
                const self = blackboard.self;
                self.navPath = [];
                if (self.body) {
                    self.body.velocity.set(0, 0, 0);
                }
                self.aiState = Monster.STATE.IDLE;
                return BT_STATUS.SUCCESS;
            })
        ]);
    }

    // ── Core Update ──────────────────────────────────────────────────────────
    update(dt) {
        if (this.isDead) return;
        super.update(dt);
        if (this.attackTimer > 0) this.attackTimer -= dt;

        // Fast heal during retreat
        if (this.aiState === Monster.STATE.RETREAT) {
            this.state.modifyHp(this.retreatHealRate * dt);
        }
    }

    /**
     * AI tick evaluating the Behavior Tree.
     * @param {EntityManager} entityManager
     */
    executeAI(entityManager) {
        if (this.isDead) return;
        this.behaviorTree.tick({ self: this, entityManager });
    }

    // ── Public API ───────────────────────────────────────────────────────────

    provoke(attacker) {
        if (this.isDead || this.aiState === Monster.STATE.RETREAT) return;
        this.aggroTarget = attacker;
        this.aiState     = Monster.STATE.CHASE;
    }

    takeDamage(rawDamage, damageType = 'PHYSICAL', attacker = null) {
        const result = super.takeDamage(rawDamage, damageType, attacker);
        if (!this.isDead && attacker && this.aiState === Monster.STATE.IDLE) {
            this.provoke(attacker);
        }
        return result;
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    _navigateTo(myPos, dest) {
        if (this.pathfinder && this.navZoneId) {
            try {
                const from    = { x: myPos.x, y: 0, z: myPos.z };
                const to      = { x: dest.x,  y: 0, z: dest.z  };
                const groupID = this.pathfinder.getGroup(this.navZoneId, from);
                const path    = this.pathfinder.findPath(from, to, this.navZoneId, groupID);
                if (path && path.length > 0) { this.setPath(path); return; }
            } catch (_) { /* fallback */ }
        }
        this.setPath([{ x: dest.x, y: 0, z: dest.z }]);
    }

    _swing(target) {
        if (this.isDead || target.isDead) return;
        this.attackTimer = 1.0 / (this.state.attackSpeed || 0.7);
        const dmg = this.state.ad;
        target.takeDamage(dmg, 'PHYSICAL', this);
        console.log(`👹 [Monster ${this.id}] attacks ${target.name} for ${dmg}`);

        const myPos = this._getPosition();
        if (window.soundGenerator) {
            window.soundGenerator.generateAttackSound(myPos, 'heavy');
        }
    }

    _getPosition() {
        return this.body?.position ?? this.mesh?.position ?? null;
    }

    _entityPos(entity) {
        return entity.body?.position ?? entity.mesh?.position ?? null;
    }

    _flatDist(a, b) {
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        return Math.sqrt(dx * dx + dz * dz);
    }
}
