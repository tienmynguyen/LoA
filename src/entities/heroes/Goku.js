import * as THREE from 'three';
import { Hero } from './Hero.js';
import { Skill } from '../../skills/Skill.js';

// ─── Q: Kamehameha (HOLD) ───────────────────────────────────────────────────────
// Hold Q to sustain a continuous energy beam. Release to cancel.
export class KamehamehaSkill extends Skill {
    constructor(owner) {
        super('Kamehameha', owner, { cooldown: 0.5, manaCost: 8, range: 18.0, maxLevel: 5, castTime: 0.1 });
        // Hold state
        this.isCharging = false;
        this._beamMesh = null;
        this._beamGeo = null;
        this._beamMat = null;
        this._chargeMesh = null;
        this._chargeGeo = null;
        this._chargeMat = null;
        this._tickTimer = 0;
        this._holdTickInterval = 0.08; // damage tick every 80ms
        this._lastDir = new THREE.Vector3(0, 0, 1);
    }

    // Called on key DOWN — start charge, then beam
    startHold(targetPos, entityManager) {
        if (!this.isLearned()) return false;
        if (this.isCharging) return false; // already active

        this.isCharging = true;
        this._targetEntityManager = entityManager;
        this._tickTimer = 0;

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const dir = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z).normalize();
        this._lastDir.copy(dir);
        const bodyAngle = Math.atan2(-dir.x, -dir.z);
        this.owner._setBodyRotationY(bodyAngle);

        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 180, 440, 'sine', 0.3, 0.5);
        }

        // Charge sphere
        this._chargeGeo = new THREE.SphereGeometry(0.3, 8, 8);
        this._chargeMat = new THREE.MeshBasicMaterial({ color: '#60a5fa', transparent: true, opacity: 0.95 });
        this._chargeMesh = new THREE.Mesh(this._chargeGeo, this._chargeMat);
        this._chargeMesh.position.set(myPos.x + dir.x * 0.7, myPos.y + 1.0, myPos.z + dir.z * 0.7);
        this.owner.scene.add(this._chargeMesh);

        // Spawn beam immediately after 150ms
        setTimeout(() => {
            if (!this.isCharging || this.owner.isDead) return;
            this._spawnBeam();
        }, 150);

        console.log(`🌀 [Goku] Q: Kamehameha HOLD START! (Lv ${this.level})`);
        return true;
    }

    _spawnBeam() {
        if (this._beamMesh) return;

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const dir = this._lastDir;
        const visualAngle = Math.atan2(dir.x, dir.z);

        const beamLen = [15, 16, 17, 18, 20];
        const beamLength = this.isLearned() ? (beamLen[Math.min(this.level - 1, 4)]) : 15;
        const beamRadius = 0.55 + this.level * 0.05;

        this._beamGeo = new THREE.CylinderGeometry(beamRadius, beamRadius, beamLength, 12);
        this._beamGeo.rotateX(Math.PI / 2);
        this._beamMat = new THREE.MeshBasicMaterial({ color: '#06b6d4', transparent: true, opacity: 0.82 });
        this._beamMesh = new THREE.Mesh(this._beamGeo, this._beamMat);
        this._beamMesh.position.set(
            myPos.x + dir.x * beamLength / 2,
            myPos.y + 1.0,
            myPos.z + dir.z * beamLength / 2
        );
        this._beamMesh.rotation.y = visualAngle;
        this.owner.scene.add(this._beamMesh);
    }

    // Called every game tick while holding
    updateHold(dt, targetPos, entityManager) {
        if (!this.isCharging || this.owner.isDead) {
            this.stopHold();
            return;
        }

        // Drain mana per tick (every 80ms)
        this._tickTimer -= dt;
        if (this._tickTimer <= 0) {
            this._tickTimer = this._holdTickInterval;

            if (this.owner.state.currentMp < this.manaCost) {
                // Out of mana — stop
                this.stopHold();
                return;
            }
            this.owner.state.modifyMp(-this.manaCost);

            // Cooldown starts per tick to prevent instant re-cast on release
            this.timer = this.cooldown;

            // Compute dmg
            const dmgs = [18, 28, 38, 50, 65];
            const dmg = (this.isLearned() ? dmgs[Math.min(this.level - 1, 4)] : 18) + this.owner.state.ad * 0.08;

            const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
            const dir = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z);
            if (dir.lengthSq() > 0) {
                dir.normalize();
                this._lastDir.copy(dir);
            }

            const beamLen = [15, 16, 17, 18, 20];
            const beamLength = this.isLearned() ? beamLen[Math.min(this.level - 1, 4)] : 15;
            const beamRadius = 0.55 + this.level * 0.05;

            // Update beam position & rotation
            if (this._beamMesh) {
                const visualAngle = Math.atan2(this._lastDir.x, this._lastDir.z);
                this._beamMesh.position.set(
                    myPos.x + this._lastDir.x * beamLength / 2,
                    myPos.y + 1.0,
                    myPos.z + this._lastDir.z * beamLength / 2
                );
                this._beamMesh.rotation.y = visualAngle;

                // Pulse opacity
                this._beamMat.opacity = 0.7 + 0.15 * Math.sin(Date.now() * 0.025);
            }

            // Update charge sphere position
            if (this._chargeMesh) {
                this._chargeMesh.position.set(
                    myPos.x + this._lastDir.x * 0.7,
                    myPos.y + 1.0,
                    myPos.z + this._lastDir.z * 0.7
                );
                const s = 0.8 + 0.3 * Math.sin(Date.now() * 0.015);
                this._chargeMesh.scale.set(s, s, s);
            }

            // Face direction
            const bodyAngle = Math.atan2(-this._lastDir.x, -this._lastDir.z);
            this.owner._setBodyRotationY(bodyAngle);

            // Damage enemies in the beam path
            const em = entityManager || this._targetEntityManager;
            if (em) {
                for (const enemy of em.getEntities()) {
                    if (enemy.isDead || enemy.team === this.owner.team) continue;
                    const ep = enemy.body ? enemy.body.position : enemy.mesh.position;
                    const toEnemy = new THREE.Vector3(ep.x - myPos.x, 0, ep.z - myPos.z);
                    const projection = toEnemy.dot(this._lastDir);
                    if (projection > 0 && projection <= beamLength + 1.0) {
                        const lateralDist = new THREE.Vector3().copy(toEnemy).addScaledVector(this._lastDir, -projection).length();
                        if (lateralDist <= beamRadius + (enemy.entityRadius || 0.4)) {
                            enemy.takeDamage(dmg, 'MAGIC', this.owner);
                        }
                    }
                }
            }
        }
    }

    // Called on key UP — stop beam
    stopHold() {
        if (!this.isCharging) return;
        this.isCharging = false;

        // Remove beam
        if (this._beamMesh && this._beamMesh.parent) {
            this.owner.scene.remove(this._beamMesh);
        }
        this._beamGeo && this._beamGeo.dispose();
        this._beamMat && this._beamMat.dispose();
        this._beamMesh = null;
        this._beamGeo = null;
        this._beamMat = null;

        // Remove charge sphere
        if (this._chargeMesh && this._chargeMesh.parent) {
            this.owner.scene.remove(this._chargeMesh);
        }
        this._chargeGeo && this._chargeGeo.dispose();
        this._chargeMat && this._chargeMat.dispose();
        this._chargeMesh = null;
        this._chargeGeo = null;
        this._chargeMat = null;

        console.log(`🌀 [Goku] Q: Kamehameha released.`);
    }

    // Skill.update override — keep ticking hold
    update(dt) {
        super.update(dt);
        if (this.isCharging) {
            // Beam is ticked externally via updateHold(); just keep CD from expiring
        }
    }
}

// ─── W: Instant Transmission ───────────────────────────────────────────────────
export class InstantTransmissionSkill extends Skill {
    constructor(owner) {
        super('Instant Transmission', owner, { cooldown: 12.0, manaCost: 30, range: 8.0, maxLevel: 5 });
    }

    cast(targetPos) {
        if (!super.canCast()) return false;

        const cds = [12.0, 11.0, 10.0, 9.0, 8.0];
        const bonuses = [40, 60, 80, 100, 120];
        this.cooldown = this.scaleByLevel(cds);
        const bonusDmg = this.scaleByLevel(bonuses);

        this.owner.state.modifyMp(-this.manaCost);
        this.startCooldown();

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;

        const dir = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z);
        const dist = Math.min(dir.length(), this.range);
        dir.normalize();
        
        const dest = new THREE.Vector3(myPos.x + dir.x * dist, 0.9, myPos.z + dir.z * dist);

        this._spawnBlinkSpark(myPos);

        if (this.owner.body) {
            this.owner.body.position.copy(dest);
            this.owner.body.velocity.set(0, 0, 0);
        }
        if (this.owner.mesh) {
            this.owner.mesh.position.copy(dest);
        }

        this._spawnBlinkSpark(dest);

        this.owner.wEmpowered = true;
        this.owner.wBonusDamage = bonusDmg;

        console.log(`⚡ [Goku] W: Instant Transmission! (Lv ${this.level})`);

        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(dest, 600, 1200, 'triangle', 0.2, 0.4);
        }

        return true;
    }

    _spawnBlinkSpark(pos) {
        const sparkGeo = new THREE.BoxGeometry(0.6, 1.8, 0.6);
        const sparkMat = new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.8 });
        const spark = new THREE.Mesh(sparkGeo, sparkMat);
        spark.position.copy(pos);
        spark.position.y += 0.9;
        this.owner.scene.add(spark);
        setTimeout(() => {
            this.owner.scene.remove(spark);
            sparkGeo.dispose();
            sparkMat.dispose();
        }, 150);
    }
}

// ─── E: Kaioken ───────────────────────────────────────────────────────────────
export class KaiokenSkill extends Skill {
    constructor(owner) {
        super('Kaioken', owner, { cooldown: 16.0, manaCost: 50, range: 0, maxLevel: 5 });
    }

    cast() {
        if (!super.canCast()) return false;

        const speeds = [1.3, 1.35, 1.4, 1.45, 1.5];
        const attackSpeeds = [0.3, 0.35, 0.4, 0.45, 0.5];
        const speedBonus = this.scaleByLevel(speeds);
        const asBonus = this.scaleByLevel(attackSpeeds);

        this.owner.state.modifyMp(-this.manaCost);
        this.startCooldown();

        this.owner.movementSpeedFactor = speedBonus;
        this.owner.state.baseStats.attackSpeed += asBonus;
        this.owner.kaiokenActive = true;

        console.log(`🔥 [Goku] E: Kaioken active! Speed +${((speedBonus - 1) * 100).toFixed(0)}%, AS +${asBonus} (Lv ${this.level})`);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 80, 240, 'sawtooth', 0.8, 1.0);
        }

        // Red aura ring
        const auraGeo = new THREE.RingGeometry(0.8, 1.2, 16);
        auraGeo.rotateX(-Math.PI / 2);
        const auraMat = new THREE.MeshBasicMaterial({ color: '#dc2626', transparent: true, opacity: 0.6, side: THREE.DoubleSide });
        const aura = new THREE.Mesh(auraGeo, auraMat);
        aura.position.copy(myPos);
        aura.position.y = 0.05;
        this.owner.scene.add(aura);

        // Flame particles above Goku
        const flameGeo = new THREE.SphereGeometry(0.15, 6, 6);
        const flameMat = new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.8 });
        const flameParticles = [];
        for (let i = 0; i < 5; i++) {
            const flame = new THREE.Mesh(flameGeo, flameMat);
            this.owner.scene.add(flame);
            flameParticles.push(flame);
        }

        const startTime = Date.now();
        const duration = 5000;
        const pulse = setInterval(() => {
            if (this.owner.isDead || (Date.now() - startTime) >= duration) {
                clearInterval(pulse);
                this.owner.scene.remove(aura);
                auraGeo.dispose();
                auraMat.dispose();
                flameParticles.forEach(f => {
                    this.owner.scene.remove(f);
                });
                flameGeo.dispose();
                flameMat.dispose();
                this.owner.movementSpeedFactor = 1.0;
                this.owner.state.baseStats.attackSpeed -= asBonus;
                this.owner.kaiokenActive = false;
                console.log(`🔥 [Goku] Kaioken expired.`);
                return;
            }

            // Health Drain: 3% max HP per second (0.3% per tick of 100ms)
            const drain = this.owner.state.maxHp * 0.003;
            this.owner.state.currentHp = Math.max(1, this.owner.state.currentHp - drain);

            const cp = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
            aura.position.copy(cp);
            aura.position.y = 0.05 + 0.02 * Math.sin(Date.now() * 0.01);
            aura.rotation.y += 0.05;

            // Animate flames
            const t = Date.now() * 0.003;
            flameParticles.forEach((f, i) => {
                const angle = (i / flameParticles.length) * Math.PI * 2 + t;
                f.position.set(
                    cp.x + Math.cos(angle) * 0.5,
                    cp.y + 1.5 + Math.sin(t * 2 + i) * 0.3,
                    cp.z + Math.sin(angle) * 0.5
                );
                f.scale.setScalar(0.8 + 0.4 * Math.sin(t * 3 + i));
            });
        }, 100);

        return true;
    }
}

// ─── R: Spirit Bomb ────────────────────────────────────────────────────────────
export class SpiritBombSkill extends Skill {
    constructor(owner) {
        super('Spirit Bomb', owner, { cooldown: 90.0, manaCost: 100, range: 12.0, maxLevel: 3, castTime: 1.5 });
    }

    cast(targetPos, projectileSystem, entityManager) {
        if (!super.canCast()) return false;

        const cds = [90.0, 80.0, 70.0];
        const damages = [250, 400, 550];
        this.cooldown = this.scaleByLevel(cds);
        const dmg = this.scaleByLevel(damages) + this.owner.state.ad * 1.0;

        this.owner.state.modifyMp(-this.manaCost);
        this.startCooldown();

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const dir = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z).normalize();

        console.log(`☄️ [Goku] R: Spirit Bomb charging! (Lv ${this.level})`);

        // Grow sphere above Goku
        const sphereGeo = new THREE.SphereGeometry(0.3, 16, 16);
        const sphereMat = new THREE.MeshStandardMaterial({
            color: '#60a5fa',
            emissive: '#1d4ed8',
            emissiveIntensity: 2.0,
            transparent: true,
            opacity: 0.8
        });
        const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
        sphereMesh.position.copy(myPos);
        sphereMesh.position.y += 3.0;
        this.owner.scene.add(sphereMesh);

        let elapsed = 0;
        const chargeIntv = setInterval(() => {
            if (this.owner.isDead || !sphereMesh.parent) {
                clearInterval(chargeIntv);
                this.owner.scene.remove(sphereMesh);
                sphereGeo.dispose();
                sphereMat.dispose();
                return;
            }
            elapsed += 0.1;
            const currentScale = 1.0 + (elapsed / 1.5) * 6.0;
            sphereMesh.scale.set(currentScale, currentScale, currentScale);

            const cp = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
            sphereMesh.position.set(cp.x, cp.y + 3.0, cp.z);

            if (window.soundGenerator && Math.random() < 0.3) {
                window.soundGenerator.generateSkillSound(cp, 300, 600, 'sine', 0.2, 0.2);
            }

            if (elapsed >= 1.5) {
                clearInterval(chargeIntv);
                console.log(`☄️ [Goku] R: Launch Spirit Bomb!`);
                
                if (window.soundGenerator) {
                    window.soundGenerator.generateExplosion(cp, 2.0);
                }

                const finalTarget = new THREE.Vector3(targetPos.x, 0.1, targetPos.z);
                const flightDir = new THREE.Vector3().subVectors(finalTarget, sphereMesh.position);
                const flightDist = flightDir.length();
                flightDir.normalize();

                const speed = 15;
                const duration = flightDist / speed;
                let flightTime = 0;

                const flightIntv = setInterval(() => {
                    flightTime += 0.03;
                    if (flightTime >= duration) {
                        clearInterval(flightIntv);

                        if (window.soundGenerator) {
                            window.soundGenerator.generateExplosion(finalTarget, 3.5);
                        }

                        const ringGeo = new THREE.RingGeometry(0.1, 4.0, 32);
                        ringGeo.rotateX(-Math.PI / 2);
                        const ringMat = new THREE.MeshBasicMaterial({ color: '#93c5fd', transparent: true, opacity: 0.9, side: THREE.DoubleSide });
                        const ring = new THREE.Mesh(ringGeo, ringMat);
                        ring.position.copy(finalTarget);
                        ring.position.y = 0.1;
                        this.owner.scene.add(ring);

                        let ringScale = 0.1;
                        const expIntv = setInterval(() => {
                            ringScale += 0.15;
                            ring.scale.set(ringScale, ringScale, ringScale);
                            ringMat.opacity = 0.9 * (1.0 - ringScale / 4.0);
                            if (ringScale >= 4.0) {
                                clearInterval(expIntv);
                                this.owner.scene.remove(ring);
                                ringGeo.dispose();
                                ringMat.dispose();
                            }
                        }, 20);

                        if (entityManager) {
                            for (const enemy of entityManager.getEntities()) {
                                if (enemy.isDead || enemy.team === this.owner.team) continue;
                                const ep = enemy.body ? enemy.body.position : enemy.mesh.position;
                                const dist = new THREE.Vector3(ep.x - finalTarget.x, 0, ep.z - finalTarget.z).length();
                                if (dist <= 4.5) {
                                    enemy.takeDamage(dmg, 'MAGIC', this.owner);
                                    enemy.movementSpeedFactor = 0.0;
                                    enemy.isKnockedUp = true;
                                    const prevY = enemy.meshOffset ? enemy.meshOffset.y : 0;
                                    let knTime = 0;
                                    const knIntv = setInterval(() => {
                                        knTime += 0.05;
                                        if (knTime < 0.6) {
                                            if (enemy.meshOffset) enemy.meshOffset.y = prevY + knTime * 4.0;
                                        } else if (knTime < 1.2) {
                                            if (enemy.meshOffset) enemy.meshOffset.y = prevY + (1.2 - knTime) * 4.0;
                                        } else {
                                            clearInterval(knIntv);
                                            if (enemy.meshOffset) enemy.meshOffset.y = prevY;
                                            enemy.movementSpeedFactor = 1.0;
                                            enemy.isKnockedUp = false;
                                        }
                                    }, 50);
                                }
                            }
                        }

                        this.owner.scene.remove(sphereMesh);
                        sphereGeo.dispose();
                        sphereMat.dispose();
                    } else {
                        sphereMesh.position.addScaledVector(flightDir, speed * 0.03);
                    }
                }, 30);
            }
        }, 100);

        return true;
    }
}

// ─── Goku Hero Class ───────────────────────────────────────────────────────────
export class Goku extends Hero {
    constructor(id, name, config = {}) {
        super(id, name, config);

        this.skills = {
            Q: new KamehamehaSkill(this),
            W: new InstantTransmissionSkill(this),
            E: new KaiokenSkill(this),
            R: new SpiritBombSkill(this)
        };
    }

    fireAutoAttack(target) {
        let dmg = this.state.ad;
        let isCrit = false;

        if (this.wEmpowered) {
            dmg += this.wBonusDamage;
            this.wEmpowered = false;
            this.wBonusDamage = 0;
            isCrit = true;

            target.movementSpeedFactor = 0.0;
            const prevY = target.meshOffset ? target.meshOffset.y : 0;
            let elapsed = 0;
            const intv = setInterval(() => {
                elapsed += 0.05;
                if (elapsed < 0.3) {
                    if (target.meshOffset) target.meshOffset.y = prevY + elapsed * 4.0;
                } else if (elapsed < 0.6) {
                    if (target.meshOffset) target.meshOffset.y = prevY + (0.6 - elapsed) * 4.0;
                } else {
                    clearInterval(intv);
                    if (target.meshOffset) target.meshOffset.y = prevY;
                    target.movementSpeedFactor = 1.0;
                }
            }, 50);

            console.log(`💥 [Goku] W strike hits ${target.name}!`);
        }

        target.takeDamage(dmg, 'PHYSICAL', this, isCrit);

        const myPos = this.body ? this.body.position : this.mesh.position;
        if (window.soundGenerator) {
            window.soundGenerator.generateAttackSound(myPos, 'sharp');
        }
    }

    // Q: hold-to-beam — called from main.js on keydown
    startCastQ(targetPos) {
        if (this.skills.Q.isLearned()) {
            this.skills.Q.startHold(targetPos, this.entityManager);
        }
    }

    // Q: release — called from main.js on keyup
    stopCastQ() {
        this.skills.Q.stopHold();
    }

    // updateHold needs to be called every frame by main.js or the hero update
    update(dt) {
        super.update(dt);
        if (this.skills.Q.isCharging) {
            const cursorPos = window._gokuQCursorPos;
            if (cursorPos) {
                this.skills.Q.updateHold(dt, cursorPos, this.entityManager);
            }
        }
    }

    castW(targetPos) {
        if (this.skills.W.isReady()) {
            this.skills.W.cast(targetPos);
        }
    }

    castE() {
        if (this.skills.E.isReady()) {
            this.skills.E.cast();
        }
    }

    castR(targetPos) {
        if (this.skills.R.isLearned() && this.skills.R.isReady()) {
            this.castSkill(this.skills.R.castTime, () => {
                this.skills.R.cast(targetPos, this.projectileSystem, this.entityManager);
            });
        } else if (!this.skills.R.isLearned()) {
            console.log(`[Goku] R: Spirit Bomb not yet learned!`);
        }
    }
}
