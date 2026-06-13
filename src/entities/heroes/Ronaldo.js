import * as THREE from 'three';
import { Hero } from './Hero.js';
import { Skill } from '../../skills/Skill.js';

// ─── Q: Power Shot ─────────────────────────────────────────────────────────────
export class PowerShotSkill extends Skill {
    constructor(owner) {
        super('Power Shot', owner, { cooldown: 8.0, manaCost: 40, range: 14.0, maxLevel: 5 });
    }

    cast(targetPos, projectileSystem, entityManager) {
        if (!super.canCast()) return false;

        const cds = [8.0, 7.5, 7.0, 6.5, 6.0];
        const damages = [90, 130, 170, 210, 250];
        this.cooldown = this.scaleByLevel(cds);
        const dmg = this.scaleByLevel(damages) + this.owner.state.ad * 0.8;

        // Deduct mana & start CD
        this.owner.state.modifyMp(-this.manaCost);
        this.startCooldown();

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const dir = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z).normalize();

        console.log(`⚽ [Ronaldo] Q: Power Shot! (Lv ${this.level})`);

        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 350, 700, 'sawtooth', 0.5, 0.4);
        }

        // Create spinning soccer ball mesh
        const ballGeo = new THREE.SphereGeometry(0.35, 8, 8);
        const ballMat = new THREE.MeshStandardMaterial({
            color: '#ffffff',
            roughness: 0.5,
            metalness: 0.1
        });
        const ballMesh = new THREE.Mesh(ballGeo, ballMat);

        // Add a smaller green/black pentagon design look (simple child meshes)
        const pGeo = new THREE.BoxGeometry(0.12, 0.12, 0.4);
        const pMat = new THREE.MeshBasicMaterial({ color: '#16a34a' });
        const p1 = new THREE.Mesh(pGeo, pMat);
        ballMesh.add(p1);

        const ballProj = projectileSystem.spawn({
            mesh: ballMesh,
            startPos: new THREE.Vector3(myPos.x, myPos.y + 0.5, myPos.z),
            dir,
            speed: 22, // Very fast!
            maxRange: this.range,
            team: this.owner.team,
            damage: dmg,
            radius: 0.5,
            onHit: (target) => {
                // Explode on hit
                if (window.soundGenerator) {
                    window.soundGenerator.generateExplosion(target.mesh.position, 1.2);
                }

                // Small explosion ring
                const expGeo = new THREE.RingGeometry(0.1, 1.5, 12);
                expGeo.rotateX(-Math.PI / 2);
                const expMat = new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.85, side: THREE.DoubleSide });
                const exp = new THREE.Mesh(expGeo, expMat);
                exp.position.copy(target.mesh.position);
                exp.position.y = 0.1;
                this.owner.scene.add(exp);

                let scale = 0.1;
                const intv = setInterval(() => {
                    scale += 0.15;
                    exp.scale.set(scale, scale, scale);
                    expMat.opacity = 0.85 * (1.0 - scale / 1.5);
                    if (scale >= 1.5) {
                        clearInterval(intv);
                        this.owner.scene.remove(exp);
                        expGeo.dispose();
                        expMat.dispose();
                    }
                }, 30);

                target.takeDamage(dmg, 'PHYSICAL', this.owner);
            }
        });

        // Spinning animation during flight
        const spinIntv = setInterval(() => {
            if (ballProj.isDead || !ballMesh.parent) {
                clearInterval(spinIntv);
                ballGeo.dispose();
                ballMat.dispose();
                pGeo.dispose();
                pMat.dispose();
            } else {
                ballMesh.rotation.x += 0.25;
                ballMesh.rotation.y += 0.15;
            }
        }, 30);

        return true;
    }
}

// ─── W: Stepover ───────────────────────────────────────────────────────────────
export class StepoverSkill extends Skill {
    constructor(owner) {
        super('Stepover', owner, { cooldown: 14.0, manaCost: 30, range: 0, maxLevel: 5 });
    }

    cast() {
        if (!super.canCast()) return false;

        const cds = [14.0, 13.0, 12.0, 11.0, 10.0];
        const speedBuffs = [1.25, 1.30, 1.35, 1.40, 1.45];
        this.cooldown = this.scaleByLevel(cds);
        const factor = this.scaleByLevel(speedBuffs);
        const duration = 2.0;

        this.owner.state.modifyMp(-this.manaCost);
        this.startCooldown();

        // Apply evasion & speed buff
        this.owner.evasionActive = true;
        const prevSpeed = this.owner.movementSpeedFactor || 1.0;
        this.owner.movementSpeedFactor = prevSpeed * factor;

        console.log(`👟 [Ronaldo] W: Stepover! Dodge 100% and Speed +${(factor-1)*100}% (Lv ${this.level})`);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 400, 600, 'triangle', 0.3, 0.3);
        }

        // Glowing speed rings at his feet
        const ringGeo = new THREE.RingGeometry(0.5, 0.8, 12);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({ color: '#16a34a', transparent: true, opacity: 0.6, side: THREE.DoubleSide });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.copy(myPos);
        ring.position.y = 0.06;
        this.owner.scene.add(ring);

        // Blurring shadow visual
        const shadowGeo = new THREE.BoxGeometry(0.8, 1.8, 0.8);
        const shadowMat = new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.35 });
        const shadow = new THREE.Mesh(shadowGeo, shadowMat);
        this.owner.scene.add(shadow);

        let elapsed = 0;
        const tick = setInterval(() => {
            elapsed += 0.1;
            if (this.owner.isDead || elapsed >= duration) {
                clearInterval(tick);
                this.owner.scene.remove(ring); ringGeo.dispose(); ringMat.dispose();
                this.owner.scene.remove(shadow); shadowGeo.dispose(); shadowMat.dispose();
                this.owner.evasionActive = false;
                this.owner.movementSpeedFactor = prevSpeed;
                return;
            }

            const cp = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
            ring.position.copy(cp);
            ring.position.y = 0.06;

            // Oscillate shadow to simulate stepping over
            shadow.position.copy(cp);
            shadow.position.x += 0.5 * Math.sin(Date.now() * 0.02);
            shadow.position.y += 0.9;
        }, 100);

        return true;
    }
}

// ─── E: Bicycle Kick ───────────────────────────────────────────────────────────
export class BicycleKickSkill extends Skill {
    constructor(owner) {
        super('Bicycle Kick', owner, { cooldown: 12.0, manaCost: 50, range: 7.0, maxLevel: 5, castTime: 0.5 });
    }

    cast(targetPos, projectileSystem, entityManager) {
        if (!super.canCast()) return false;

        const cds = [12.0, 11.0, 10.0, 9.0, 8.0];
        const damages = [80, 115, 150, 185, 220];
        this.cooldown = this.scaleByLevel(cds);
        const dmg = this.scaleByLevel(damages) + this.owner.state.ad * 0.6;

        // Deduct mana & start CD
        this.owner.state.modifyMp(-this.manaCost);
        this.startCooldown();

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const dir = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z).normalize();

        console.log(`🤸 [Ronaldo] E: Bicycle Kick acrobatic flip! (Lv ${this.level})`);

        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 450, 900, 'sawtooth', 0.45, 0.4);
        }

        // Acrobatic flip animation of Ronaldo's mesh
        const mesh = this.owner.mesh;
        let angleOffset = 0;
        const animIntv = setInterval(() => {
            angleOffset += 0.35;
            if (mesh) {
                mesh.rotation.x = -angleOffset; // Flip backwards
            }
            if (angleOffset >= Math.PI * 2) {
                clearInterval(animIntv);
                if (mesh) mesh.rotation.x = 0; // reset
            }
        }, 25);

        // Spawn gold soccer ball projectile
        const ballGeo = new THREE.SphereGeometry(0.38, 8, 8);
        const ballMat = new THREE.MeshStandardMaterial({
            color: '#fbbf24', // Golden ball
            metalness: 0.8,
            roughness: 0.2
        });
        const ballMesh = new THREE.Mesh(ballGeo, ballMat);

        projectileSystem.spawn({
            mesh: ballMesh,
            startPos: new THREE.Vector3(myPos.x, myPos.y + 0.8, myPos.z),
            dir,
            speed: 18,
            maxRange: this.range,
            team: this.owner.team,
            damage: dmg,
            radius: 0.6,
            onHit: (target) => {
                // Damage & Knockback & Stun
                target.takeDamage(dmg, 'PHYSICAL', this.owner);
                
                // Knockback
                const tb = target.body ? target.body.position : target.mesh.position;
                const knockbackDir = new THREE.Vector3(tb.x - myPos.x, 0, tb.z - myPos.z).normalize();
                if (target.body) {
                    target.body.position.addScaledVector(knockbackDir, 1.8);
                } else {
                    target.mesh.position.addScaledVector(knockbackDir, 1.8);
                }

                // Stun 1.2s
                target.movementSpeedFactor = 0.0;
                console.log(`💫 Ronaldo E stuns ${target.name}`);
                setTimeout(() => {
                    if (target && !target.isDead) {
                        target.movementSpeedFactor = 1.0;
                    }
                }, 1200);

                if (window.soundGenerator) {
                    window.soundGenerator.generateExplosion(tb, 1.0);
                }
            }
        });

        // Flight clean up
        setTimeout(() => {
            ballGeo.dispose();
            ballMat.dispose();
        }, 1000);

        return true;
    }
}

// ─── R: SIUUU! ────────────────────────────────────────────────────────────────
export class SiuuuSkill extends Skill {
    constructor(owner) {
        super('SIUUU!', owner, { cooldown: 80.0, manaCost: 100, range: 10.0, maxLevel: 3, castTime: 0.8 });
    }

    cast(targetPos, projectileSystem, entityManager) {
        if (!super.canCast()) return false;

        const cds = [80.0, 70.0, 60.0];
        const damages = [200, 350, 500];
        this.cooldown = this.scaleByLevel(cds);
        const dmg = this.scaleByLevel(damages) + this.owner.state.ad * 1.0;

        // Deduct mana & start CD
        this.owner.state.modifyMp(-this.manaCost);
        this.startCooldown();

        console.log(`🐐 [Ronaldo] R: SIUUU Celebration! Jump high! (Lv ${this.level})`);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;

        // Jump high in air (invulnerable)
        const prevMeshY = this.owner.meshOffset ? this.owner.meshOffset.y : 0;
        this.owner.isInvulnerable = true;
        this.owner.movementSpeedFactor = 0.0; // freeze in horizontal placement

        let time = 0;
        const jumpIntv = setInterval(() => {
            time += 0.05;
            if (time < 0.4) {
                // Rising up
                if (this.owner.meshOffset) this.owner.meshOffset.y = prevMeshY + time * 12.0; // rises up to 4.8 units
            } else if (time < 0.8) {
                // Slamming down at target position
                const progress = (time - 0.4) / 0.4;
                const currentPos = new THREE.Vector3().lerpVectors(myPos, targetPos, progress);
                
                if (this.owner.body) {
                    this.owner.body.position.copy(currentPos);
                    this.owner.body.position.y = 0.9;
                }
                if (this.owner.mesh) {
                    this.owner.mesh.position.copy(currentPos);
                }

                if (this.owner.meshOffset) this.owner.meshOffset.y = prevMeshY + (1.0 - progress) * 4.8;
            } else {
                clearInterval(jumpIntv);
                
                // Landing!
                if (this.owner.meshOffset) this.owner.meshOffset.y = prevMeshY;
                this.owner.isInvulnerable = false;
                this.owner.movementSpeedFactor = 1.0;

                // Play SIUUU Sound Synthesized!
                // SIUUU: sliding pitch swoop down with low frequency rasp
                if (window.soundGenerator) {
                    // Start sound at 350Hz, sweep down to 80Hz over 0.6s
                    window.soundGenerator.generateSkillSound(targetPos, 350, 80, 'sawtooth', 0.8, 0.6);
                    window.soundGenerator.generateExplosion(targetPos, 3.0);
                }

                // Show floating text
                if (window.spawnDamageText) {
                    // Borrow damage text mechanism to display a giant SIUUU! above head
                    window.spawnDamageText(this.owner, "SIUUUUU!!! 🐐");
                }

                // Massive white/green shockwave ring on ground
                const ringGeo = new THREE.RingGeometry(0.1, 5.0, 24);
                ringGeo.rotateX(-Math.PI / 2);
                const ringMat = new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.9, side: THREE.DoubleSide });
                const ring = new THREE.Mesh(ringGeo, ringMat);
                ring.position.copy(targetPos);
                ring.position.y = 0.1;
                this.owner.scene.add(ring);

                let scale = 0.1;
                const exp = setInterval(() => {
                    scale += 0.25;
                    ring.scale.set(scale, scale, scale);
                    ringMat.opacity = 0.9 * (1.0 - scale / 5.0);
                    if (scale >= 5.0) {
                        clearInterval(exp);
                        this.owner.scene.remove(ring);
                        ringGeo.dispose();
                        ringMat.dispose();
                    }
                }, 20);

                // AoE damage and knockback
                if (entityManager) {
                    for (const enemy of entityManager.getEntities()) {
                        if (enemy.isDead || enemy.team === this.owner.team) continue;
                        const ep = enemy.body ? enemy.body.position : enemy.mesh.position;
                        const diff = new THREE.Vector3(ep.x - targetPos.x, 0, ep.z - targetPos.z);
                        const dist = diff.length();
                        if (dist <= 5.2) {
                            enemy.takeDamage(dmg, 'PHYSICAL', this.owner);
                            
                            // Knockback away from landing center
                            diff.normalize();
                            if (enemy.body) {
                                enemy.body.position.addScaledVector(diff, 2.8);
                            } else {
                                enemy.mesh.position.addScaledVector(diff, 2.8);
                            }
                        }
                    }
                }

                // Boost nearby allies' attack speed by 50% for 4.0s
                if (entityManager) {
                    for (const ally of entityManager.getEntities()) {
                        if (ally.isDead || ally.team !== this.owner.team) continue;
                        const ap = ally.body ? ally.body.position : ally.mesh.position;
                        const dist = new THREE.Vector3(ap.x - targetPos.x, 0, ap.z - targetPos.z).length();
                        if (dist <= 6.0) {
                            const prevAs = ally.state.attackSpeed;
                            ally.state.attackSpeed += prevAs * 0.5;
                            console.log(`🚀 SIUUU buffed ${ally.name}'s Attack Speed!`);
                            setTimeout(() => {
                                if (ally && !ally.isDead) {
                                    ally.state.attackSpeed -= prevAs * 0.5;
                                }
                            }, 4000);
                        }
                    }
                }
            }
        }, 50);

        return true;
    }
}

// ─── Ronaldo Hero Class ───────────────────────────────────────────────────────
export class Ronaldo extends Hero {
    constructor(id, name, config = {}) {
        super(id, name, config);

        this.skills = {
            Q: new PowerShotSkill(this),
            W: new StepoverSkill(this),
            E: new BicycleKickSkill(this),
            R: new SiuuuSkill(this)
        };
    }

    castQ(targetPos) {
        if (this.skills.Q.isLearned() && this.skills.Q.isReady() && this.projectileSystem) {
            this.castSkill(this.skills.Q.castTime, () => {
                this.skills.Q.cast(targetPos, this.projectileSystem, this.entityManager);
            });
        }
    }

    castW() {
        if (this.skills.W.isLearned() && this.skills.W.isReady()) {
            this.skills.W.cast();
        }
    }

    castE(targetPos) {
        if (this.skills.E.isLearned() && this.skills.E.isReady() && this.projectileSystem) {
            this.castSkill(this.skills.E.castTime, () => {
                this.skills.E.cast(targetPos, this.projectileSystem, this.entityManager);
            });
        }
    }

    castR(targetPos) {
        if (this.skills.R.isLearned() && this.skills.R.isReady()) {
            this.castSkill(this.skills.R.castTime, () => {
                this.skills.R.cast(targetPos, this.projectileSystem, this.entityManager);
            });
        } else if (!this.skills.R.isLearned()) {
            console.log(`[Ronaldo] R: SIUUU not yet learned!`);
        }
    }
}
