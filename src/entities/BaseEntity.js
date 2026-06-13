import { GameState } from '../state/GameState.js';
import { EventEmitter } from '../core/EventEmitter.js';
import { ProceduralAnimator } from '../core/EntityBuilder.js';

/**
 * BaseEntity Class
 * Serves as the foundation for Heroes, Minions, Monsters, and other interactive elements.
 * Unifies Three.js (Visual), Cannon.js (Physics), and GameState (Attributes).
 */
export class BaseEntity {
    constructor(id, name, config = {}) {
        this.id = id;
        this.name = name;
        this.team = config.team || 'NEUTRAL'; // 'BLUE', 'RED', 'NEUTRAL'
        this.entityType = config.entityType || 'UNKNOWN'; // 'HERO', 'MINION', 'MONSTER', 'TOWER'
        this.entityManager = config.entityManager || null;

        // Event Emitter (Observer Pattern Component)
        this.events = new EventEmitter();

        // GameState Component (Gold, Level, Inventory, Stats)
        this.state = new GameState(config.statsConfig, this);

        // Core Engine Links
        this.mesh = config.mesh || null;                         // Three.js Object3D
        this.body = config.body || null;                         // Cannon.js Body
        this.scene = config.scene || null;                       // Three.js Scene (for VFX spawning)
        this.projectileSystem = config.projectileSystem || null; // ProjectileSystem reference

        // Physics State tracking for interpolation (Smoothes movement)
        this.prevPosition = { x: 0, y: 0, z: 0 };
        this.prevQuaternion = { x: 0, y: 0, z: 0, w: 1 };

        // Position offsets (in case mesh pivot does not match physics body center)
        this.meshOffset = config.meshOffset ? { ...config.meshOffset } : { x: 0, y: 0, z: 0 };
        if (this.body && !config.meshOffset && this.entityType !== 'TOWER') {
            for (const shape of this.body.shapes) {
                if (shape.height !== undefined) {
                    this.meshOffset.y = -shape.height / 2;
                    break;
                } else if (shape.halfExtents !== undefined) {
                    this.meshOffset.y = -shape.halfExtents.y;
                    break;
                }
            }
        }

        // Navigation (three-pathfinding attributes)
        this.navPath = [];            // Array of Vector3 waypoints from pathfinder
        this.currentWaypointIndex = 0;
        this.movementSpeedFactor = 1.0; // Modifier (slows, boosts)

        // Targeting and AI
        this.targetEntity = null;
        this.isDead = false;

        // KDA Stats tracking
        this.kills = 0;
        this.deaths = 0;
        this.assists = 0;

        // Event hooks
        this.onDeath = null;
        
        // Visual feedback
        this.hitFlashTimer = 0;

        // Stealth state
        this.isStealth = false;
        this._prevIsStealth = false;

        // Initialize position tracking if body exists
        this.syncPreviousState();
    }

    /**
     * Cache physics state right before stepping the physics world.
     * This is crucial for rendering interpolation.
     */
    syncPreviousState() {
        if (this.body) {
            this.prevPosition.x = this.body.position.x;
            this.prevPosition.y = this.body.position.y;
            this.prevPosition.z = this.body.position.z;

            this.prevQuaternion.x = this.body.quaternion.x;
            this.prevQuaternion.y = this.body.quaternion.y;
            this.prevQuaternion.z = this.body.quaternion.z;
            this.prevQuaternion.w = this.body.quaternion.w;
        }
    }

    /**
     * Interpolates the visual Three.js mesh between the last physics tick and the current physics tick.
     * @param {number} alpha - Interpolation ratio [0, 1] (time elapsed since last tick / fixed timestep)
     */
    interpolateVisuals(alpha) {
        if (!this.mesh || !this.body) return;

        // Interpolate position
        this.mesh.position.x = this.prevPosition.x + (this.body.position.x - this.prevPosition.x) * alpha + this.meshOffset.x;
        this.mesh.position.y = this.prevPosition.y + (this.body.position.y - this.prevPosition.y) * alpha + this.meshOffset.y;
        this.mesh.position.z = this.prevPosition.z + (this.body.position.z - this.prevPosition.z) * alpha + this.meshOffset.z;

        // Slerp rotation
        // In actual Three.js, you can use:
        // this.mesh.quaternion.copy(this.prevQuaternion).slerp(this.body.quaternion, alpha)
        // Here we provide a simplified quaternion slerp to avoid absolute Three.js library dependencies
        this._slerpQuaternions(
            this.mesh.quaternion,
            this.prevQuaternion,
            this.body.quaternion,
            alpha
        );
    }

    /**
     * Basic physics and logic update (e.g. regenerative stat updates, path steering).
     * @param {number} dt - Delta time in seconds since last frame.
     */
    update(dt) {
        if (this.isDead) return;

        // Visual feedback hit flash countdown
        if (this.hitFlashTimer > 0) {
            this.hitFlashTimer -= dt;
            if (this.hitFlashTimer <= 0) {
                this._resetHitFlashColor();
            }
        }

        // Update health/mana passive regeneration
        this.state.update(dt);

        // Check health for death condition
        if (this.state.currentHp <= 0) {
            this.die();
        }

        // Process path steering if navigation path exists
        if (this.navPath.length > 0 && this.body) {
            this._steerTowardsPath(dt);
        }

        // Procedural joint/limb animation tick
        ProceduralAnimator.update(this, dt);

        // Stealth fade transitions
        if (this.isStealth !== this._prevIsStealth) {
            this._prevIsStealth = this.isStealth;
            this._updateStealthVisuals();
        }
    }

    /**
     * Steer the physics body towards the current NavMesh waypoint.
     */
    _steerTowardsPath(dt) {
        if (this.currentWaypointIndex >= this.navPath.length) {
            this.navPath = [];
            return;
        }

        const targetPoint = this.navPath[this.currentWaypointIndex];
        const currentPos = this.body.position;

        // Calculate direction vector (horizontal only for MOBA grounding)
        const dx = targetPoint.x - currentPos.x;
        const dz = targetPoint.z - currentPos.z;
        const distance = Math.sqrt(dx * dx + dz * dz);

        // Check if we arrived at the current waypoint (radius threshold)
        const arrivalThreshold = 0.2;
        if (distance < arrivalThreshold) {
            this.currentWaypointIndex++;
            return;
        }

        // Move body towards waypoint
        const dirX = dx / distance;
        const dirZ = dz / distance;

        // Scale: 380 move speed * 0.055 = ~21 units/sec (extremely fast feel)
        const speed = (this.state.moveSpeed * 0.055) * this.movementSpeedFactor;
        
        // Apply velocity to the physics body (leaving Y velocity to gravity/jumping)
        this.body.velocity.x = dirX * speed;
        this.body.velocity.z = dirZ * speed;

        // Face the direction of movement (Horizontal rotation, flipped 180 deg because model faces -Z)
        const targetAngle = Math.atan2(-dirX, -dirZ);
        // Slowly rotate physics body towards target angle for smoother steering
        const currentAngle = this._getBodyRotationY();
        const nextAngle = this._lerpAngle(currentAngle, targetAngle, dt * 10);
        this._setBodyRotationY(nextAngle);
    }

    /**
     * Set target waypoint coordinates for NavMesh movement
     * @param {Array} pathPoints - List of Vector3 waypoints from three-pathfinding
     */
    setPath(pathPoints) {
        if (!pathPoints || pathPoints.length === 0) return;
        this.navPath = pathPoints;
        this.currentWaypointIndex = 0;
    }

    takeDamage(rawDamage, damageType = 'PHYSICAL', attacker = null, isCrit = false) {
        if (this.isDead) return 0;

        let damageMitigation = 0;
        if (damageType === 'PHYSICAL') {
            const armor = this.state.armor;
            damageMitigation = armor >= 0 ? (100 / (100 + armor)) : (2 - (100 / (100 - armor)));
        } else if (damageType === 'MAGICAL') {
            const mr = this.state.mr;
            damageMitigation = mr >= 0 ? (100 / (100 + mr)) : (2 - (100 / (100 - mr)));
        } else {
            damageMitigation = 1.0; // TRUE DAMAGE
        }

        const actualDamage = Math.max(0, Math.floor(rawDamage * damageMitigation));
        this.state.modifyHp(-actualDamage);

        if (actualDamage > 0) {
            this.hitFlashTimer = 0.12; // 120ms duration
            this._applyHitFlashColor(0xffffff); // solid white hit flash

            // Apply a quick physical hit recoil (tilt torso backward)
            if (this.mesh && this.mesh.userData && this.mesh.userData.limbs && this.mesh.userData.limbs.torso) {
                this.mesh.userData.limbs.torso.rotation.x = 0.22;
            }

            // Instanced particle burst VFX
            if (window.vfxManager && this.mesh) {
                const pos = this.mesh.position;
                const vfxType = damageType === 'MAGICAL' ? 'lightning' : (isCrit ? 'explosion' : 'fire');
                const pCount = isCrit ? 22 : 10;
                window.vfxManager.spawnBurst(pos.x, pos.y + 0.6, pos.z, pCount, vfxType);
            }

            // Invoke floating text HUD if available
            if (window.spawnDamageText) {
                window.spawnDamageText(this, actualDamage, isCrit);
            }

            // Camera shake triggers
            if (window.playerHero && this.id === window.playerHero.id) {
                // Shake on critical hit or significant damage received
                if (isCrit || actualDamage > this.state.maxHp * 0.08) {
                    if (window.cameraFollow && typeof window.cameraFollow.shake === 'function') {
                        window.cameraFollow.shake(0.4, 0.25);
                    }
                }
            } else if (attacker && window.playerHero && attacker.id === window.playerHero.id && isCrit) {
                // Tiny shake on player land crit for game feel
                if (window.cameraFollow && typeof window.cameraFollow.shake === 'function') {
                    window.cameraFollow.shake(0.18, 0.15);
                }
            }
        }

        // If dead, assign credit to attacker
        if (this.state.currentHp <= 0) {
            this.die(attacker);
        }

        return actualDamage;
    }

    die(killer = null) {
        if (this.isDead) return;
        this.isDead = true;
        this.deaths++;
        
        // Stop movement
        if (this.body) {
            if (this.body.velocity && this.body.velocity.set) {
                this.body.velocity.set(0, 0, 0);
            }
            if (this.body.angularVelocity && this.body.angularVelocity.set) {
                this.body.angularVelocity.set(0, 0, 0);
            }
        }

        if (this.entityType !== 'TOWER' && this.entityType !== 'NEXUS') {
            const goldReward = this.goldReward ?? (this.entityType === 'HERO' ? 300 : (this.entityType === 'MINION' ? 20 : 60));
            const xpReward = this.xpReward ?? (this.entityType === 'HERO' ? 100 : (this.entityType === 'MINION' ? 40 : 80));

            // 1. Reward gold to killer if killer is an opposing hero (only heroes track/use gold)
            if (killer && killer.state && killer.state.addGold) {
                if (killer.entityType === 'HERO') {
                    killer.state.addGold(goldReward);
                    if (window.spawnGoldText) {
                        window.spawnGoldText(killer, goldReward);
                    }
                }
                if (typeof killer.kills === 'number') {
                    killer.kills++;
                }
            }

            // 2. Distribute XP to nearby opposing team heroes (within 18 units)
            let sharedXpRecipientHeroes = [];
            const xpShareRange = 18.0;

            if (this.entityManager) {
                const dyingPos = this.body ? this.body.position : (this.mesh ? this.mesh.position : null);
                if (dyingPos) {
                    // Determine target team to receive XP
                    let targetTeam = null;
                    if (this.team === 'BLUE') {
                        targetTeam = 'RED';
                    } else if (this.team === 'RED') {
                        targetTeam = 'BLUE';
                    } else if (this.team === 'NEUTRAL') {
                        targetTeam = killer ? killer.team : null;
                    }

                    for (const entity of this.entityManager.entities.values()) {
                        if (entity.entityType === 'HERO' && !entity.isDead) {
                            if (!targetTeam || targetTeam === 'NEUTRAL' || entity.team === targetTeam) {
                                const heroPos = entity.body ? entity.body.position : entity.mesh.position;
                                if (heroPos) {
                                    const dx = heroPos.x - dyingPos.x;
                                    const dz = heroPos.z - dyingPos.z;
                                    const dist = Math.sqrt(dx * dx + dz * dz);
                                    if (dist <= xpShareRange) {
                                        sharedXpRecipientHeroes.push(entity);
                                    }
                                }
                            }
                        }
                    }
                }
            }

            if (sharedXpRecipientHeroes.length > 0) {
                // Split XP among nearby heroes
                const splitXp = Math.floor(xpReward / sharedXpRecipientHeroes.length);
                sharedXpRecipientHeroes.forEach(hero => {
                    hero.state.addExperience(splitXp);
                    if (window.spawnXpText) {
                        window.spawnXpText(hero, splitXp);
                    }
                });
            } else {
                // Fallback: if no heroes are nearby, but killer is a hero of the opposing team, they get the full XP
                if (killer && killer.entityType === 'HERO' && killer.state && killer.state.addExperience) {
                    const targetTeam = this.team === 'BLUE' ? 'RED' : (this.team === 'RED' ? 'BLUE' : null);
                    if (!targetTeam || killer.team === targetTeam) {
                        killer.state.addExperience(xpReward);
                        if (window.spawnXpText) {
                            window.spawnXpText(killer, xpReward);
                        }
                    }
                }
            }
        }

        if (this.onDeath) {
            this.onDeath(this, killer);
        }
    }

    /**
     * Mathematical Helpers
     */

    _slerpQuaternions(out, q1, q2, t) {
        // Safe spherical linear interpolation for custom structure matching THREE.Quaternion
        let ax = q1.x, ay = q1.y, az = q1.z, aw = q1.w;
        let bx = q2.x, by = q2.y, bz = q2.z, bw = q2.w;

        let cosHalfTheta = ax * bx + ay * by + az * bz + aw * bw;

        if (cosHalfTheta < 0) {
            bx = -bx; by = -by; bz = -bz; bw = -bw;
            cosHalfTheta = -cosHalfTheta;
        }

        if (cosHalfTheta >= 1.0) {
            out.x = ax; out.y = ay; out.z = az; out.w = aw;
            return;
        }

        const sinHalfTheta = Math.sqrt(1.0 - cosHalfTheta * cosHalfTheta);
        if (Math.abs(sinHalfTheta) < 0.001) {
            out.x = 0.5 * (ax + bx);
            out.y = 0.5 * (ay + by);
            out.z = 0.5 * (az + bz);
            out.w = 0.5 * (aw + bw);
            return;
        }

        const halfTheta = Math.atan2(sinHalfTheta, cosHalfTheta);
        const ratioA = Math.sin((1 - t) * halfTheta) / sinHalfTheta;
        const ratioB = Math.sin(t * halfTheta) / sinHalfTheta;

        out.x = ax * ratioA + bx * ratioB;
        out.y = ay * ratioA + by * ratioB;
        out.z = az * ratioA + bz * ratioB;
        out.w = aw * ratioA + bw * ratioB;
    }

    _getBodyRotationY() {
        if (!this.body) return 0;
        // Extracts the Euler angle for Y rotation from the quaternion
        const q = this.body.quaternion;
        const siny_cosp = 2 * (q.w * q.y + q.x * q.z);
        const cosy_cosp = 1 - 2 * (q.y * q.y + q.z * q.z);
        return Math.atan2(siny_cosp, cosy_cosp);
    }

    _setBodyRotationY(angle) {
        if (!this.body) return;
        // Updates quaternion of the physics body to represent rotation around Y axis
        const halfAngle = angle * 0.5;
        this.body.quaternion.x = 0;
        this.body.quaternion.y = Math.sin(halfAngle);
        this.body.quaternion.z = 0;
        this.body.quaternion.w = Math.cos(halfAngle);
    }

    _lerpAngle(current, target, t) {
        // Lerp angle handling wrapping at PI / -PI
        let diff = (target - current) % (2 * Math.PI);
        if (diff < -Math.PI) diff += 2 * Math.PI;
        if (diff > Math.PI) diff -= 2 * Math.PI;
        return current + diff * Math.min(1, Math.max(0, t));
    }

    _applyHitFlashColor(colorHex) {
        if (!this.mesh) return;
        this.mesh.traverse(child => {
            if (child.isMesh && child.material) {
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                for (const mat of mats) {
                    if (mat.emissive) {
                        if (mat.userData.originalEmissive === undefined) {
                            mat.userData.originalEmissive = mat.emissive.getHex();
                            mat.userData.originalEmissiveIntensity = mat.emissiveIntensity ?? 0;
                        }
                        mat.emissive.setHex(colorHex);
                        mat.emissiveIntensity = 1.0;
                    }
                }
            }
        });
    }

    _resetHitFlashColor() {
        if (!this.mesh) return;
        this.mesh.traverse(child => {
            if (child.isMesh && child.material) {
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                for (const mat of mats) {
                    if (mat.emissive && mat.userData.originalEmissive !== undefined) {
                        mat.emissive.setHex(mat.userData.originalEmissive);
                        mat.emissiveIntensity = mat.userData.originalEmissiveIntensity;
                    }
                }
            }
        });
    }

    _updateStealthVisuals() {
        if (!this.mesh) return;
        const opacityTarget = this.isStealth ? 0.45 : 1.0;
        const transparentTarget = this.isStealth;

        this.mesh.traverse(child => {
            if (child.isMesh && child.material) {
                const mats = Array.isArray(child.material) ? child.material : [child.material];
                for (const mat of mats) {
                    mat.transparent = transparentTarget;
                    mat.opacity = opacityTarget;
                    mat.needsUpdate = true;
                }
            }
        });
    }
}
