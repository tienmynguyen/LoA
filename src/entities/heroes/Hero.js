import * as THREE from 'three';
import { BaseEntity } from '../BaseEntity.js';
import { StateMachine, State } from '../../core/StateMachine.js';

/**
 * -------------------------------------------------------------
 * Hero FSM States
 * -------------------------------------------------------------
 */

class HeroIdleState extends State {
    enter() {
        this.owner.navPath = [];
        if (this.owner.body) {
            this.owner.body.velocity.x = 0;
            this.owner.body.velocity.z = 0;
        }
    }

    update(dt) {
        // If we have an active target lock, transition to MOVE/ATTACK check
        if (this.owner.targetEntity) {
            this.stateMachine.changeState('MOVE');
        }
    }
}

class HeroMoveState extends State {
    enter(targetPosition, pathfinder) {
        if (targetPosition) {
            this.owner.calculatePathTo(targetPosition, pathfinder);
        }
    }

    update(dt) {
        const myPos = this.owner.body ? this.owner.body.position : (this.owner.mesh ? this.owner.mesh.position : null);
        if (!myPos) return;

        // If chasing a target, recalculate distance and pathing
        if (this.owner.targetEntity) {
            const target = this.owner.targetEntity;
            if (target.isDead) {
                this.owner.targetEntity = null;
                this.stateMachine.changeState('IDLE');
                return;
            }

            const targetPos = target.body ? target.body.position : target.mesh.position;
            const dx = targetPos.x - myPos.x;
            const dz = targetPos.z - myPos.z;
            const distance = Math.sqrt(dx * dx + dz * dz);

            // Compute edge-to-edge attack range
            const attackThreshold = this.owner.attackRange + this.owner.entityRadius + (target.entityRadius || 0.4);

            if (distance <= attackThreshold) {
                // Target is in range: Switch to ATTACK
                this.stateMachine.changeState('ATTACK');
                return;
            } else {
                // Target out of range: Chase target position
                this.owner.setPath([targetPos]); 
            }
        }

        // If the path becomes empty, return to IDLE
        if (this.owner.navPath.length === 0) {
            this.stateMachine.changeState('IDLE');
        }
    }
}

class HeroAttackState extends State {
    enter() {
        // Stop movement
        this.owner.navPath = [];
        if (this.owner.body) {
            this.owner.body.velocity.x = 0;
            this.owner.body.velocity.z = 0;
        }
    }

    update(dt) {
        const target = this.owner.targetEntity;
        
        // Return to IDLE if target is invalid or dead
        if (!target || target.isDead) {
            this.owner.targetEntity = null;
            this.stateMachine.changeState('IDLE');
            return;
        }

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const targetPos = target.body ? target.body.position : target.mesh.position;

        const dx = targetPos.x - myPos.x;
        const dz = targetPos.z - myPos.z;
        const distance = Math.sqrt(dx * dx + dz * dz);

        // Check if target ran out of attack range
        const attackThreshold = this.owner.attackRange + this.owner.entityRadius + (target.entityRadius || 0.4);
        if (distance > attackThreshold) {
            // Out of range: Switch back to MOVE state to chase target
            this.stateMachine.changeState('MOVE');
            return;
        }

        // Rotate to face enemy target (flipped 180 deg because model faces -Z)
        if (this.owner.body) {
            const angleToTarget = Math.atan2(-dx, -dz);
            this.owner._setBodyRotationY(angleToTarget);
        }

        // Trigger auto-attack if off cooldown
        if (this.owner.attackTimer <= 0) {
            this.performAutoAttack(target);
        }
    }

    performAutoAttack(target) {
        // Reset auto-attack timer: 1 / AttackSpeed
        this.owner.attackTimer = 1.0 / this.owner.state.attackSpeed;
        this.owner.fireAutoAttack(target);
    }
}

class HeroSkillState extends State {
    enter(castDuration, skillCallback) {
        this.castTimer = castDuration;
        this.skillCallback = skillCallback;
        console.log(`[FSM] ${this.owner.name} entered SKILL state. Cast duration: ${castDuration}s`);
        
        // Freeze movement during skill cast
        this.owner.navPath = [];
        if (this.owner.body) {
            this.owner.body.velocity.x = 0;
            this.owner.body.velocity.z = 0;
        }
    }

    update(dt) {
        this.castTimer -= dt;
        if (this.castTimer <= 0) {
            console.log(`[FSM] ${this.owner.name} cast timer complete. Triggering callback...`);
            try {
                if (this.skillCallback) this.skillCallback();
            } catch (err) {
                console.error(`[FSM] Error during skill callback execution:`, err);
            }
            this.stateMachine.changeState('IDLE');
        }
    }
}

/**
 * -------------------------------------------------------------
 * Hero Class Definition
 * -------------------------------------------------------------
 */
export class Hero extends BaseEntity {
    constructor(id, name, config = {}) {
        config.entityType = 'HERO';
        super(id, name, config);

        // Hero parameters
        this.entityRadius = config.entityRadius ?? 0.5; // Hitbox radius
        this.attackRange = config.attackRange ?? 1.25;  // Melee attack range
        this.attackTimer = 0;

        // Summoner Spell global cooldown tracker
        this.summonerSpellGcd = 0;

        this.navmeshZone = config.navmeshZone || 'level1';

        // Skill point progression: start with 1 point to assign at level 1
        this.skillPoints = 1;

        // Setup FSM State Machine
        this.stateMachine = new StateMachine(this);
        this.stateMachine.addState('IDLE', new HeroIdleState(this, this.stateMachine));
        this.stateMachine.addState('MOVE', new HeroMoveState(this, this.stateMachine));
        this.stateMachine.addState('ATTACK', new HeroAttackState(this, this.stateMachine));
        this.stateMachine.addState('SKILL', new HeroSkillState(this, this.stateMachine));

        // Default state
        this.stateMachine.changeState('IDLE');
    }

    /**
     * Attempt to upgrade a skill by key (Q/W/E/R).
     * Enforces: R only at hero levels 6, 11, 16.
     * @returns {boolean} true if upgrade was successful
     */
    upgradeSkill(key) {
        if (this.skillPoints <= 0) {
            console.log(`[Skill] No skill points available for ${this.name}!`);
            return false;
        }
        const skill = this.skills && this.skills[key];
        if (!skill) {
            console.log(`[Skill] ${this.name} has no skill at slot ${key}`);
            return false;
        }
        if (!skill.canUpgrade()) {
            console.log(`[Skill] ${this.name}'s ${skill.name} is already max level.`);
            return false;
        }
        // Ultimate (R) restriction: only at levels 6, 11, 16
        if (key === 'R') {
            const lvl = this.state.level;
            const allowedUltLevels = [6, 11, 16];
            const currentUltLevel = skill.level;
            const requiredHeroLevel = allowedUltLevels[currentUltLevel]; // 0→6, 1→11, 2→16
            if (requiredHeroLevel && lvl < requiredHeroLevel) {
                console.log(`[Skill] ${this.name} must be level ${requiredHeroLevel} to upgrade R (currently ${lvl}).`);
                return false;
            }
        }
        skill.upgrade();
        this.skillPoints--;
        console.log(`[Skill] ${this.name} upgraded ${skill.name} to level ${skill.level}!`);
        if (this.events) this.events.emit('skillUpgraded', { key, skill });
        return true;
    }

    /** Auto-allocate skill points (used by AI heroes on level up) */
    autoUpgradeSkill() {
        if (!this.skills || this.skillPoints <= 0) return;
        // Priority: Q > E > W > R (only R if at allowed levels)
        const priority = ['Q', 'E', 'W', 'R'];
        for (const key of priority) {
            if (this.upgradeSkill(key)) return;
        }
    }

    /**
     * Interface for InputController commands
     * @param {Object} coords - Ground target {x,y,z} or target BaseEntity
     * @param {Object} pathfinder - Optional three-pathfinding NavMesh
     */
    handleMoveCommand(coords, pathfinder = null) {
        this.targetEntity = null; // Clear any attack target

        // Always recalculate the path immediately — even if already in MOVE state.
        // This bypasses the FSM same-state guard so right-clicking a new point
        // instantly re-routes the hero without waiting to reach the old destination.
        if (coords) {
            this.calculatePathTo(coords, pathfinder);
        }

        // Transition to MOVE only if not already there; otherwise the path
        // update above is sufficient (enter() would overwrite it).
        if (this.stateMachine.currentStateName !== 'MOVE') {
            this.stateMachine.changeState('MOVE', null, pathfinder);
        }
    }

    handleAttackCommand(targetEntity, pathfinder = null) {
        this.targetEntity = targetEntity;
        this.stateMachine.changeState('MOVE', null, pathfinder);
    }

    castSkill(castDuration, skillCallback) {
        this.stateMachine.changeState('SKILL', castDuration, skillCallback);
    }

    /**
     * Calculate route via NavMesh or direct fallback
     */
    calculatePathTo(targetPosition, pathfinder = null) {
        const startPos = this.body ? this.body.position : this.mesh.position;
        if (pathfinder) {
            const groupID = pathfinder.getGroup(this.navmeshZone, startPos);
            const path = pathfinder.findPath(startPos, targetPosition, this.navmeshZone, groupID);
            if (path && path.length > 0) {
                this.setPath(path);
                return;
            }
        }
        this.setPath([targetPosition]);
    }

    fireAutoAttack(target) {
        const critChance = this.id === 'yasuo' ? 0.40 : 0.20;
        const isCrit = Math.random() < critChance;
        const dmg = isCrit ? this.state.ad * 2.0 : this.state.ad;

        const myPos = this.body ? this.body.position : this.mesh.position;
        const targetPos = target.body ? target.body.position : target.mesh.position;

        const isRanged = this.id === 'ashe' || this.id === 'sontung';

        if (isRanged && this.projectileSystem) {
            // Ranged Attack Projectile
            const dir = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z).normalize();
            
            // Build visual projectile
            let projMesh;
            if (this.id === 'ashe') {
                // Ice crystal arrow representation
                const arrowGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.8, 4);
                arrowGeo.rotateX(Math.PI / 2);
                const arrowMat = new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.9 });
                projMesh = new THREE.Mesh(arrowGeo, arrowMat);
                projMesh.lookAt(targetPos);
            } else {
                // Son Tung: Pink star/music note sphere
                const starGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
                const starMat = new THREE.MeshBasicMaterial({ color: '#ec4899' });
                projMesh = new THREE.Mesh(starGeo, starMat);
            }

            this.projectileSystem.spawn({
                mesh: projMesh,
                startPos: new THREE.Vector3(myPos.x, myPos.y + 0.9, myPos.z),
                dir,
                speed: 18.0,
                maxRange: this.attackRange * 1.5,
                team: this.team,
                damage: dmg,
                radius: 0.4,
                onHit: (hitEntity) => {
                    if (hitEntity.team !== this.team && !hitEntity.isDead) {
                        hitEntity.takeDamage(dmg, 'PHYSICAL', this, isCrit);
                        if (window.soundGenerator) {
                            window.soundGenerator.generateAttackSound(hitEntity.mesh.position, 'heavy');
                        }
                    }
                }
            });

            if (window.soundGenerator) {
                window.soundGenerator.generateSkillSound(myPos, 700, 1100, 'sine', 0.1, 0.5);
            }
        } else {
            // Melee Attack (Garen, Yasuo, Goku, Ronaldo, etc.)
            console.log(`⚔️  [Hero ${this.name}] Melee attacks ${target.name}${isCrit ? ' [CRITICAL HIT!] 💥' : ''}`);
            target.takeDamage(dmg, 'PHYSICAL', this, isCrit);

            if (window.soundGenerator) {
                window.soundGenerator.generateAttackSound(myPos, this.id === 'yasuo' ? 'sharp' : 'heavy');
            }

            // Create beautiful thematic basic attack slash VFX
            if (this.scene) {
                let themeColor = '#ffffff';
                if (this.id === 'yasuo') themeColor = '#38bdf8';      // Wind/blue
                else if (this.id === 'garen') themeColor = '#fbbf24';  // Demacian gold
                else if (this.id === 'goku') themeColor = '#f97316';   // Kaioken orange/red
                else if (this.id === 'ronaldo') themeColor = '#ef4444'; // Crimson strike

                // Arc slash indicator
                const arcGeo = new THREE.RingGeometry(0.1, 0.7, 16, 1, 0, Math.PI);
                const arcMat = new THREE.MeshBasicMaterial({
                    color: themeColor,
                    side: THREE.DoubleSide,
                    transparent: true,
                    opacity: 0.8,
                    blending: THREE.AdditiveBlending
                });
                const arcMesh = new THREE.Mesh(arcGeo, arcMat);
                arcMesh.position.copy(targetPos);
                arcMesh.position.y += 0.6;
                arcMesh.rotation.x = Math.random() * Math.PI;
                arcMesh.rotation.y = Math.random() * Math.PI;
                this.scene.add(arcMesh);

                setTimeout(() => {
                    this.scene.remove(arcMesh);
                    arcGeo.dispose();
                    arcMat.dispose();
                }, 140);
            }
        }
    }

    update(dt) {
        if (this.isDead) return;

        // Base entity attributes regen and navigation updates
        super.update(dt);

        // Cooldown timer tick
        if (this.attackTimer > 0) {
            this.attackTimer -= dt;
        }

        // Tick down Summoner Spell GCD
        if (this.summonerSpellGcd > 0) {
            this.summonerSpellGcd -= dt;
            if (this.summonerSpellGcd < 0) this.summonerSpellGcd = 0;
        }

        // Update skill cooldowns
        if (this.skills) {
            for (const skill of Object.values(this.skills)) {
                if (skill && skill.update) skill.update(dt);
            }
        }

        // FSM update tick
        this.stateMachine.update(dt);
    }

    /** Grant a skill point and emit event (called from level-up hooks) */
    grantSkillPoint() {
        this.skillPoints++;
        if (this.events) this.events.emit('skillPointGranted', this.skillPoints);
        console.log(`[Skill] ${this.name} gained a skill point! Total: ${this.skillPoints}`);
    }
}
