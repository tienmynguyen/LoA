import * as THREE from 'three';
import { Hero } from './Hero.js';
import { Skill } from '../../skills/Skill.js';

// ─── Q: Decisive Strike ───────────────────────────────────────────────────────
export class DecisiveStrikeSkill extends Skill {
    constructor(owner) {
        super('Decisive Strike', owner, { cooldown: 8.0, manaCost: 0, range: 0, maxLevel: 5 });
    }

    cast() {
        if (!super.cast()) return false;

        // Scale by level: cooldowns decrease, speed & damage bonus increases
        const speedBonuses = [1.30, 1.35, 1.40, 1.45, 1.50];
        const dmgBonuses   = [30,   40,   55,   65,   80  ];
        const cds          = [8.0,  7.5,  7.0,  6.5,  6.0 ];
        this.cooldown = this.scaleByLevel(cds);

        this.owner.movementSpeedFactor = this.scaleByLevel(speedBonuses);
        this.owner.qEmpowered = true;
        this.owner.qBonusDamage = this.scaleByLevel(dmgBonuses);
        console.log(`🛡️ [Garen] Cast Q: Decisive Strike! (Lv ${this.level})`);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 200, 700, 'sine', 0.4, 0.6);
        }

        if (window.nebulaVFXManager) {
            window.nebulaVFXManager.spawnGarenQTrail(this.owner, 3.0);
        }

        setTimeout(() => {
            if (this.owner && !this.owner.isDead && this.owner.qEmpowered) {
                this.owner.movementSpeedFactor = 1.0;
                this.owner.qEmpowered = false;
                this.owner.qBonusDamage = 0;
                console.log(`🛡️ [Garen] Decisive Strike expired.`);
            }
        }, 3000);

        return true;
    }
}

// ─── W: Courage ───────────────────────────────────────────────────────────────
export class CourageSkill extends Skill {
    constructor(owner) {
        super('Courage', owner, { cooldown: 23.0, manaCost: 0, range: 0, maxLevel: 5 });
        this.shieldMesh = null;
    }

    cast() {
        if (!super.cast()) return false;

        const cds         = [23, 21, 19, 17, 15];
        const reductions  = [0.30, 0.35, 0.40, 0.45, 0.50];
        this.cooldown = this.scaleByLevel(cds);
        const reduction = this.scaleByLevel(reductions);
        const duration  = 3.0;

        console.log(`🛡️ [Garen] Cast W: Courage! DR ${(reduction*100).toFixed(0)}% for ${duration}s (Lv ${this.level})`);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 300, 450, 'triangle', 0.65, 0.5);
        }

        // Apply DR buff
        this.owner.damageReductionFactor = 1.0 - reduction;

        if (window.nebulaVFXManager) {
            window.nebulaVFXManager.spawnGarenWShield(this.owner, duration);
        }

        // Golden shield dome visual
        const geo = new THREE.SphereGeometry(1.4, 16, 12);
        const mat = new THREE.MeshStandardMaterial({
            color: '#fbbf24',
            emissive: '#fbbf24',
            emissiveIntensity: 1.0,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        this.shieldMesh = new THREE.Mesh(geo, mat);
        if (this.owner.scene) this.owner.scene.add(this.shieldMesh);

        const start = Date.now();
        const pulse = () => {
            if (!this.shieldMesh) return;
            const elapsed = (Date.now() - start) / 1000;
            if (elapsed >= duration) {
                this._clearShield();
                return;
            }
            const pos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
            this.shieldMesh.position.set(pos.x, pos.y + 0.9, pos.z);
            this.shieldMesh.rotation.y += 0.04;
            mat.opacity = 0.35 + 0.15 * Math.sin(elapsed * 8);
            requestAnimationFrame(pulse);
        };
        pulse();

        setTimeout(() => {
            this.owner.damageReductionFactor = 1.0;
            this._clearShield();
            console.log(`🛡️ [Garen] Courage ended.`);
        }, duration * 1000);

        return true;
    }

    _clearShield() {
        if (this.shieldMesh) {
            if (this.owner.scene) this.owner.scene.remove(this.shieldMesh);
            this.shieldMesh.geometry.dispose();
            this.shieldMesh.material.dispose();
            this.shieldMesh = null;
        }
    }
}

// ─── E: Judgment ──────────────────────────────────────────────────────────────
export class JudgmentSkill extends Skill {
    constructor(owner) {
        super('Judgment', owner, { cooldown: 9.0, manaCost: 0, range: 0, maxLevel: 5 });
    }

    cast(scene) {
        if (!super.cast()) return false;

        const cds = [9.0, 8.5, 8.0, 7.0, 6.0];
        this.cooldown = this.scaleByLevel(cds);

        console.log(`⚔️ [Garen] Cast E: Judgment! (Lv ${this.level})`);
        
        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 220, 110, 'sawtooth', 0.35, 0.7);
        }
        
        this.owner.startSpinning(scene);
        return true;
    }
}

// ─── R: Demacian Justice ──────────────────────────────────────────────────────
export class DemacianJusticeSkill extends Skill {
    constructor(owner) {
        super('Demacian Justice', owner, { cooldown: 120.0, manaCost: 0, range: 20, maxLevel: 3 });
    }

    cast(target) {
        if (!super.cast()) return false;

        const cds        = [120, 100, 80];
        const baseDmgs   = [150, 250, 350];
        this.cooldown = this.scaleByLevel(cds);
        const baseDmg = this.scaleByLevel(baseDmgs);

        if (!target || target.isDead) {
            console.log(`⚔️ [Garen] R needs a valid target!`);
            this.timer = 0; // refund cooldown
            return false;
        }

        const targetPos = target.body ? target.body.position : target.mesh.position;
        const missingHpPercent = 1.0 - (target.state.currentHp / target.state.maxHp);
        const dmg = Math.floor(baseDmg + missingHpPercent * 400);

        console.log(`⚖️ [Garen] R: Demacian Justice on ${target.name} for ${dmg} true damage! (Lv ${this.level})`);

        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(targetPos, 80, 400, 'sawtooth', 0.45, 0.8);
        }

        if (window.cameraFollow && typeof window.cameraFollow.shake === 'function') {
            window.cameraFollow.shake(0.8, 0.6);
        }

        // Sky sword visual – falls from above
        const scene = this.owner.scene;
        if (scene) {
            const bladeGeo = new THREE.BoxGeometry(0.5, 5.0, 0.15);
            const bladeMat = new THREE.MeshStandardMaterial({
                color: '#ffd700',
                emissive: '#fffacd',
                emissiveIntensity: 4.0,
                transparent: true,
                opacity: 0.9
            });
            const sword = new THREE.Mesh(bladeGeo, bladeMat);
            sword.position.set(targetPos.x, targetPos.y + 12, targetPos.z);
            scene.add(sword);

            // Glow ring on ground
            const ringGeo = new THREE.RingGeometry(0.1, 2.5, 32);
            ringGeo.rotateX(-Math.PI / 2);
            const ringMat = new THREE.MeshBasicMaterial({ color: '#ffd700', transparent: true, opacity: 0.7, side: THREE.DoubleSide });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.position.set(targetPos.x, 0.05, targetPos.z);
            scene.add(ring);

            const dropStart = sword.position.y;
            const dropEnd   = targetPos.y + 0.5;
            const duration  = 0.45;
            let elapsed = 0;

            const animDrop = (dt) => {
                elapsed += dt;
                const t = Math.min(elapsed / duration, 1.0);
                sword.position.y = dropStart + (dropEnd - dropStart) * (t * t);
                ring.material.opacity = 0.7 * (1.0 - t * 0.5);

                if (t < 1.0) {
                    requestAnimationFrame(() => animDrop(1/60));
                } else {
                    // Impact: deal damage, spawn explosion burst
                    target.takeDamage(dmg, 'TRUE', this.owner);

                    if (window.vfxManager) {
                        window.vfxManager.spawnBurst(targetPos.x, targetPos.y, targetPos.z, 60, 'explosion');
                    }
                    if (window.nebulaVFXManager) {
                        window.nebulaVFXManager.spawnGarenRImpact(targetPos);
                    }
                    if (window.soundGenerator) {
                        window.soundGenerator.generateExplosion(targetPos, 1.6);
                    }

                    setTimeout(() => {
                        scene.remove(sword);
                        scene.remove(ring);
                        bladeMat.dispose();
                        bladeGeo.dispose();
                        ringMat.dispose();
                        ringGeo.dispose();
                    }, 500);
                }
            };
            animDrop(1/60);
        } else {
            // No scene fallback: deal damage directly
            target.takeDamage(dmg, 'TRUE', this.owner);
        }

        return true;
    }
}

// ─── Garen Hero Class ─────────────────────────────────────────────────────────
export class Garen extends Hero {
    constructor(id, name, config = {}) {
        config.attackRange = 1.25;
        config.entityRadius = 0.55;
        super(id, name, config);

        this.qEmpowered = false;
        this.qBonusDamage = 0;
        this.isSpinning = false;
        this.spinTimer = 0;
        this.spinTickTimer = 0;
        this.damageReductionFactor = 1.0;

        // Visual scene link
        this.scene = config.scene || null;
        this.entityManager = config.entityManager || null;
        this.spinVisualMesh = null;

        // Complete 4-skill kit
        this.skills = {
            Q: new DecisiveStrikeSkill(this),
            W: new CourageSkill(this),
            E: new JudgmentSkill(this),
            R: new DemacianJusticeSkill(this)
        };
    }

    /** Override takeDamage to apply Courage damage reduction */
    takeDamage(amount, type, source, isCrit) {
        const reducedAmount = type !== 'TRUE' ? amount * this.damageReductionFactor : amount;
        return super.takeDamage(reducedAmount, type, source, isCrit);
    }

    fireAutoAttack(target) {
        let dmg = this.state.ad;
        let suffix = '';

        if (this.qEmpowered) {
            dmg += this.qBonusDamage;
            this.qEmpowered = false;
            this.qBonusDamage = 0;
            this.movementSpeedFactor = 1.0;
            suffix = ' (Empowered Decisive Strike! 🗡️)';
        }

        const isCrit = Math.random() < 0.20;
        if (isCrit) { dmg *= 2.0; suffix += ' [CRITICAL!] 💥'; }

        console.log(`⚔️ [Garen] Attacks ${target.name}${suffix}`);
        target.takeDamage(dmg, 'PHYSICAL', this, isCrit);
    }

    castQ() {
        if (this.skills.Q.isReady()) this.skills.Q.cast();
    }

    castW() {
        if (this.skills.W.isReady()) this.skills.W.cast();
    }

    castE() {
        if (this.skills.E.isReady() && this.scene) {
            this.castSkill(this.skills.E.castTime, () => {
                this.skills.E.cast(this.scene);
            });
        }
    }

    /** R: must pass the nearest/targeted enemy */
    castR(targetPos) {
        if (!this.skills.R.isReady()) return;
        // Find closest enemy to cursor position
        let closest = null;
        let minDist = this.skills.R.range;
        if (this.entityManager) {
            for (const ent of this.entityManager.getEntities()) {
                if (ent.isDead || ent.team === this.team) continue;
                const ep = ent.body ? ent.body.position : ent.mesh.position;
                const dx = ep.x - targetPos.x;
                const dz = ep.z - targetPos.z;
                const d = Math.sqrt(dx*dx + dz*dz);
                if (d < minDist) { minDist = d; closest = ent; }
            }
        }
        if (closest) {
            this.castSkill(0.2, () => this.skills.R.cast(closest));
        } else {
            console.log(`[Garen] No target in R range.`);
        }
    }

    startSpinning(scene) {
        this.isSpinning = true;
        this.spinTimer = this.skills.E ? (2.5 + this.skills.E.level * 0.1) : 3.0;
        this.spinTickTimer = 0;

        if (window.nebulaVFXManager) {
            window.nebulaVFXManager.spawnGarenECyclone(this, this.spinTimer);
        }

        const outerGeo = new THREE.TorusGeometry(2.4, 0.08, 8, 32);
        outerGeo.rotateX(-Math.PI / 2);
        const outerMat = new THREE.MeshStandardMaterial({
            color: '#fbbf24', emissive: '#d97706', emissiveIntensity: 3.0,
            transparent: true, opacity: 0.85
        });
        this.spinVisualMesh = new THREE.Mesh(outerGeo, outerMat);
        scene.add(this.spinVisualMesh);

        const innerGeo = new THREE.TorusGeometry(1.3, 0.05, 8, 24);
        innerGeo.rotateX(-Math.PI / 2);
        const innerMat = new THREE.MeshStandardMaterial({
            color: '#f97316', emissive: '#ea580c', emissiveIntensity: 4.0,
            transparent: true, opacity: 0.9
        });
        this.spinVisualMeshInner = new THREE.Mesh(innerGeo, innerMat);
        scene.add(this.spinVisualMeshInner);

        const decalGeo = new THREE.RingGeometry(0.1, 2.4, 32);
        decalGeo.rotateX(-Math.PI / 2);
        const decalMat = new THREE.MeshBasicMaterial({
            color: '#fbbf24', transparent: true, opacity: 0.18, side: THREE.DoubleSide
        });
        this.spinVisualDecal = new THREE.Mesh(decalGeo, decalMat);
        scene.add(this.spinVisualDecal);

        // Particle vortex
        const particleCount = 70;
        const particleGeo = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        this.spinParticlesData = [];
        for (let i = 0; i < particleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 0.4 + Math.random() * 2.0;
            const y = Math.random() * 1.5;
            const speed = 4.0 + Math.random() * 5.0;
            const riseSpeed = 0.5 + Math.random() * 1.0;
            this.spinParticlesData.push({ angle, radius, y, speed, riseSpeed });
            positions[i * 3]     = radius * Math.cos(angle);
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = radius * Math.sin(angle);
        }
        particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const particleMat = new THREE.PointsMaterial({
            color: '#f59e0b', size: 0.22, transparent: true, opacity: 0.9,
            blending: THREE.AdditiveBlending, depthWrite: false
        });
        this.spinParticles = new THREE.Points(particleGeo, particleMat);
        scene.add(this.spinParticles);
    }

    stopSpinning() {
        this.isSpinning = false;
        if (this.scene) {
            const remove = (mesh) => {
                if (mesh) {
                    this.scene.remove(mesh);
                    mesh.geometry.dispose();
                    mesh.material.dispose();
                }
            };
            remove(this.spinVisualMesh);     this.spinVisualMesh = null;
            remove(this.spinVisualMeshInner); this.spinVisualMeshInner = null;
            remove(this.spinVisualDecal);    this.spinVisualDecal = null;
            if (this.spinParticles) {
                this.scene.remove(this.spinParticles);
                this.spinParticles.geometry.dispose();
                this.spinParticles.material.dispose();
                this.spinParticles = null;
                this.spinParticlesData = [];
            }
        }
    }

    update(dt) {
        super.update(dt);
        if (this.isDead) {
            if (this.isSpinning) this.stopSpinning();
            return;
        }

        if (this.isSpinning) {
            this.spinTimer -= dt;
            const myPos = this.mesh.position;

            if (this.spinVisualMesh) {
                this.spinVisualMesh.position.set(myPos.x, 0.15, myPos.z);
                this.spinVisualMesh.rotation.y += dt * 8.0;
            }
            if (this.spinVisualMeshInner) {
                this.spinVisualMeshInner.position.set(myPos.x, 0.35, myPos.z);
                this.spinVisualMeshInner.rotation.y -= dt * 11.0;
            }
            if (this.spinVisualDecal) {
                this.spinVisualDecal.position.set(myPos.x, 0.05, myPos.z);
                const scale = 1.0 + 0.08 * Math.sin(this.spinTimer * 16.0);
                this.spinVisualDecal.scale.set(scale, 1, scale);
            }
            if (this.spinParticles) {
                this.spinParticles.position.copy(myPos);
                const positions = this.spinParticles.geometry.attributes.position.array;
                for (let i = 0; i < this.spinParticlesData.length; i++) {
                    const data = this.spinParticlesData[i];
                    data.angle += data.speed * dt;
                    data.y += data.riseSpeed * dt;
                    if (data.y > 1.6) { data.y = 0; data.radius = 0.4 + Math.random() * 2.0; }
                    positions[i*3]     = data.radius * Math.cos(data.angle);
                    positions[i*3 + 1] = data.y;
                    positions[i*3 + 2] = data.radius * Math.sin(data.angle);
                }
                this.spinParticles.geometry.attributes.position.needsUpdate = true;
            }

            // AoE tick damage every 0.5s
            this.spinTickTimer += dt;
            if (this.spinTickTimer >= 0.5) {
                this.spinTickTimer = 0;
                if (window.soundGenerator) {
                    window.soundGenerator.generateAttackSound(myPos, 'heavy');
                }
                const centerPos = this.body ? this.body.position : myPos;
                const range = 2.6;
                const tickDmg = Math.floor(20 + (this.skills.E ? this.skills.E.level * 15 : 15) + this.state.ad * 0.25);
                if (this.entityManager) {
                    for (const enemy of this.entityManager.getEntities()) {
                        if (enemy.isDead || enemy.team === this.team) continue;
                        const ep = enemy.body ? enemy.body.position : enemy.mesh.position;
                        const dx = ep.x - centerPos.x, dz = ep.z - centerPos.z;
                        if (Math.sqrt(dx*dx + dz*dz) <= range + (enemy.entityRadius || 0.4)) {
                            enemy.takeDamage(tickDmg, 'PHYSICAL', this);
                        }
                    }
                }
            }

            if (this.spinTimer <= 0) this.stopSpinning();
        }
    }
}
