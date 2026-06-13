import { BaseEntity } from './BaseEntity.js';

/**
 * Minion Class
 * Autonomous lane creep with a State Machine:
 *   - FOLLOW_PATH : Move along pre-defined lane waypoints
 *   - ATTACK      : Lock onto nearest enemy and engage
 *   - RETREAT     : (Unused for minions; they never retreat, but stub is here for extensibility)
 *
 * Integrates with three-pathfinding if a `pathfinder` + `zoneId` are supplied.
 */
export class Minion extends BaseEntity {
    // ── States ──────────────────────────────────────────────────────────────
    static STATE = Object.freeze({ FOLLOW_PATH: 'FOLLOW_PATH', ATTACK: 'ATTACK', RETREAT: 'RETREAT' });

    constructor(id, name, config = {}) {
        config.entityType = 'MINION';
        super(id, name, config);

        // ── Combat params ────────────────────────────────────────────────────
        this.aggroRange   = config.aggroRange   ?? 8.0;
        this.attackRange  = config.attackRange  ?? 1.5;
        this.entityRadius = config.entityRadius ?? 0.4;

        // ── Timers ───────────────────────────────────────────────────────────
        this.attackTimer      = 0;
        this.aiTickInterval   = 0.2;
        this.aiTimer          = Math.random() * this.aiTickInterval;

        // ── State ────────────────────────────────────────────────────────────
        this.aiState     = Minion.STATE.FOLLOW_PATH;
        this.aggroTarget = null;

        // ── Lane waypoints ───────────────────────────────────────────────────
        this.lanePath                = config.lanePath || [];
        this.currentLaneWaypointIndex = 0;

        // ── NavMesh ──────────────────────────────────────────────────────────
        // Set externally via minionManager after construction
        this.pathfinder = null;
        this.navZoneId  = null;
        this.groupID    = null;
    }

    /** Assign a lane route; also kicks off movement immediately */
    setLanePath(waypoints) {
        this.lanePath                = waypoints;
        this.currentLaneWaypointIndex = 0;
        this._advanceToLaneWaypoint();
    }

    // ── Core Update ──────────────────────────────────────────────────────────
    update(dt) {
        if (this.isDead) return;
        super.update(dt);

        if (this.attackTimer > 0) this.attackTimer -= dt;
    }

    /**
     * Full AI evaluation (called externally at a fixed tick rate).
     * @param {EntityManager} entityManager
     */
    executeAI(entityManager) {
        if (this.isDead) return;

        const myPos = this._getPosition();
        if (!myPos) return;

        // ── 1. Validate existing aggro target ───────────────────────────────
        if (this.aggroTarget) {
            const tPos = this._entityPos(this.aggroTarget);
            if (this.aggroTarget.isDead || !tPos) {
                this._loseAggro();
            } else {
                const dist = this._flatDist(myPos, tPos);
                let targetVisible = true;
                if (this.aggroTarget.isStealth) {
                    const sameZone = this.isStealth && this.stealthZoneId === this.aggroTarget.stealthZoneId;
                    if (dist > 2.5 && !sameZone) {
                        targetVisible = false;
                    }
                }

                // If currently attacking a non-structure, but an enemy structure (TOWER, NEXUS) is in aggro range,
                // lose aggro to re-acquire the structure immediately.
                const currentIsStructure = (this.aggroTarget.entityType === 'TOWER' || this.aggroTarget.entityType === 'NEXUS');
                if (!currentIsStructure) {
                    const opponentTeam = this.team === 'BLUE' ? 'RED' : 'BLUE';
                    const nearby = entityManager.getEntitiesInRadius(myPos, this.aggroRange, { team: opponentTeam });
                    const hasStructure = nearby.some(item => !item.entity.isDead && (item.entity.entityType === 'TOWER' || item.entity.entityType === 'NEXUS'));
                    if (hasStructure) {
                        this.aggroTarget = null;
                    }
                }

                if (this.aggroTarget && (dist > this.aggroRange * 1.5 || !targetVisible)) {
                    this._loseAggro();
                }
            }
        }

        // ── 2. Scan for enemies if idle / lost target ───────────────────────
        if (!this.aggroTarget) {
            const opponentTeam = this.team === 'BLUE' ? 'RED' : 'BLUE';
            const nearby = entityManager.getEntitiesInRadius(myPos, this.aggroRange, { team: opponentTeam });
            
            // Filter targets based on stealth
            const visibleTargets = nearby.filter(item => {
                const entity = item.entity;
                if (entity.isStealth) {
                    const sameZone = this.isStealth && this.stealthZoneId === entity.stealthZoneId;
                    return item.distance <= 2.5 || sameZone;
                }
                return true;
            });

            if (visibleTargets.length > 0) {
                // Priority:
                // 1. TOWER or NEXUS (weight 3)
                // 2. MINION (weight 2)
                // 3. HERO (weight 1)
                let bestTarget = null;
                let bestWeight = -1;

                for (const target of visibleTargets) {
                    const entity = target.entity;
                    let weight = 0;
                    if (entity.entityType === 'TOWER' || entity.entityType === 'NEXUS') {
                        weight = 3;
                    } else if (entity.entityType === 'MINION') {
                        weight = 2;
                    } else if (entity.entityType === 'HERO') {
                        weight = 1;
                    }

                    if (weight > bestWeight) {
                        bestWeight = weight;
                        bestTarget = entity;
                    } else if (weight === bestWeight) {
                        // Tie breaker: choose the closer target
                        const bestDist = bestTarget ? this._flatDist(myPos, this._entityPos(bestTarget)) : Infinity;
                        if (target.distance < bestDist) {
                            bestTarget = entity;
                        }
                    }
                }

                if (bestTarget) {
                    this.aggroTarget = bestTarget;
                    this.aiState     = Minion.STATE.ATTACK;
                } else {
                    this.aiState = Minion.STATE.FOLLOW_PATH;
                }
            } else {
                this.aiState = Minion.STATE.FOLLOW_PATH;
            }
        }

        // ── 3. Execute current state ─────────────────────────────────────────
        switch (this.aiState) {
            case Minion.STATE.ATTACK:      this._stateAttack(myPos); break;
            case Minion.STATE.FOLLOW_PATH: this._stateFollowPath(myPos); break;
        }
    }

    // ── State Handlers ───────────────────────────────────────────────────────

    _stateAttack(myPos) {
        const target = this.aggroTarget;
        if (!target) { this.aiState = Minion.STATE.FOLLOW_PATH; return; }

        const tPos = this._entityPos(target);
        if (!tPos) return;

        const dist            = this._flatDist(myPos, tPos);
        const attackThreshold = this.attackRange + this.entityRadius + (target.entityRadius ?? 0.5);

        if (dist <= attackThreshold) {
            // ── In range: stop and swing ─────────────────────────────────────
            this.navPath = [];
            if (this.body) {
                this.body.velocity.x = 0;
                this.body.velocity.z = 0;
                const dx = tPos.x - myPos.x;
                const dz = tPos.z - myPos.z;
                this._setBodyRotationY(Math.atan2(-dx, -dz));
            }
            if (this.attackTimer <= 0) this._swing(target);
        } else {
            // ── Out of range: pathfind to target ─────────────────────────────
            this._navigateTo(myPos, { x: tPos.x, z: tPos.z });
        }
    }

    _stateFollowPath(myPos) {
        if (this.lanePath.length === 0) return;

        const wp   = this.lanePath[this.currentLaneWaypointIndex];
        const dist = this._flatDist(myPos, wp);

        if (dist < 0.6) {
            // Reached waypoint — advance (clamp at last)
            if (this.currentLaneWaypointIndex < this.lanePath.length - 1) {
                this.currentLaneWaypointIndex++;
            }
        }

        this._navigateTo(myPos, this.lanePath[this.currentLaneWaypointIndex]);
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    /** Navigate to a destination using NavMesh if available, else direct steering */
    _navigateTo(myPos, dest) {
        if (this.pathfinder && this.navZoneId) {
            try {
                const from = { x: myPos.x, y: 0, z: myPos.z };
                const to   = { x: dest.x,  y: 0, z: dest.z  };

                const groupID = this.pathfinder.getGroup(this.navZoneId, from);
                const path    = this.pathfinder.findPath(from, to, this.navZoneId, groupID);

                if (path && path.length > 0) {
                    this.setPath(path);
                    return;
                }
            } catch (_) { /* fallback to direct */ }
        }
        // Direct steering fallback
        this.setPath([{ x: dest.x, y: 0, z: dest.z }]);
    }

    _navigateToLaneWaypoint() {
        const wp = this.lanePath[this.currentLaneWaypointIndex];
        if (wp) this.setPath([{ x: wp.x, y: 0, z: wp.z }]);
    }

    _advanceToLaneWaypoint() {
        this._navigateToLaneWaypoint();
    }

    _swing(target) {
        if (this.isDead || target.isDead) return;
        this.attackTimer = 1.0 / (this.state.attackSpeed || 0.625);
        target.takeDamage(this.state.ad, 'PHYSICAL', this);
        console.log(`⚔️  [Minion ${this.id}] attacks ${target.name} for ${this.state.ad} dmg`);

        const myPos = this._getPosition();
        if (window.soundGenerator) {
            const profile = this.attackRange > 2.5 ? 'ranged' : 'heavy';
            window.soundGenerator.generateAttackSound(myPos, profile);
        }

        if (window.nebulaVFXManager) {
            const tPos = target.body ? target.body.position : target.mesh.position;
            window.nebulaVFXManager.spawnMiniImpact(tPos, this.team);
        }
    }

    _loseAggro() {
        this.aggroTarget = null;
        this.aiState     = Minion.STATE.FOLLOW_PATH;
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
