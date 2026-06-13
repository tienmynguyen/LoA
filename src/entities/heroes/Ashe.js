import * as THREE from 'three';
import { Hero } from './Hero.js';
import { Skill } from '../../skills/Skill.js';

// ─── Q: Ranger's Focus ────────────────────────────────────────────────────────
export class RangersFocusSkill extends Skill {
    constructor(owner) {
        super("Ranger's Focus", owner, { cooldown: 8.0, manaCost: 50, range: 0, maxLevel: 5 });
        this.isActive = false;
    }

    cast() {
        if (!super.cast()) return false;

        const cds       = [8.0, 7.5, 7.0, 6.0, 5.0];
        const asBonuses = [0.20, 0.30, 0.40, 0.50, 0.60];
        const manaCosts = [50, 45, 40, 35, 30];
        this.cooldown = this.scaleByLevel(cds);
        this.manaCost = this.scaleByLevel(manaCosts);

        const asBonus = this.scaleByLevel(asBonuses);
        const duration = 4.0;

        console.log(`🏹 [Ashe] Q: Ranger's Focus! +${(asBonus*100).toFixed(0)}% AS for ${duration}s (Lv ${this.level})`);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 400, 800, 'sine', 0.45, 0.5);
        }

        // Store original AS multiplier and apply buff
        this.owner.attackSpeedMultiplier = 1.0 + asBonus;
        this.owner.rangersFocusActive = true;
        this.isActive = true;

        if (window.nebulaVFXManager) {
            window.nebulaVFXManager.spawnAsheQFrost(this.owner, duration);
        }

        setTimeout(() => {
            this.owner.attackSpeedMultiplier = 1.0;
            this.owner.rangersFocusActive = false;
            this.isActive = false;
            console.log(`🏹 [Ashe] Ranger's Focus ended.`);
        }, duration * 1000);

        return true;
    }
}

// ─── W: Volley ────────────────────────────────────────────────────────────────
export class VolleySkill extends Skill {
    constructor(owner) {
        super('Volley', owner, { cooldown: 14.0, manaCost: 50, range: 12, maxLevel: 5 });
    }

    cast(targetPos, projectileSystem) {
        if (!super.cast(targetPos)) return false;

        const cds         = [14.0, 12.0, 10.0,  8.0,  6.0];
        const arrowCounts = [5,     6,     7,     8,    9  ];
        const manaCosts   = [50,    45,    40,    35,   30 ];
        this.cooldown = this.scaleByLevel(cds);
        this.manaCost = this.scaleByLevel(manaCosts);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const dx = targetPos.x - myPos.x;
        const dz = targetPos.z - myPos.z;
        const baseAngle = Math.atan2(dx, dz);
        const arrowCount = this.scaleByLevel(arrowCounts);
        const coneAngle = Math.PI / 4;
        const angleStart = baseAngle - coneAngle / 2;
        const angleStep  = coneAngle / (arrowCount - 1);

        console.log(`🏹 [Ashe] W: Volley! ${arrowCount} arrows (Lv ${this.level})`);

        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 600, 220, 'triangle', 0.25, 0.65);
        }

        for (let i = 0; i < arrowCount; i++) {
            const angle = angleStart + i * angleStep;
            const dir = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle)).normalize();

            const arrowGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.55, 6);
            arrowGeo.rotateX(Math.PI / 2);
            const arrowMat = new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.9 });
            const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);

            const arrowProj = projectileSystem.spawn({
                mesh: arrowMesh,
                startPos: new THREE.Vector3(myPos.x, myPos.y + 0.8, myPos.z),
                dir, speed: 16,
                maxRange: this.range,
                team: this.owner.team,
                damage: Math.floor(this.owner.state.ad * 0.7 + 20 * this.level),
                radius: 0.2
            });

            if (window.nebulaVFXManager) {
                window.nebulaVFXManager.attachFrostTrail(arrowProj, 1.0);
            }
        }
        return true;
    }
}

// ─── E: Hawkshot ──────────────────────────────────────────────────────────────
export class HawkshotSkill extends Skill {
    constructor(owner) {
        super('Hawkshot', owner, { cooldown: 90.0, manaCost: 0, range: 30, maxLevel: 5 });
    }

    cast(targetPos, projectileSystem) {
        if (!super.cast(targetPos)) return false;

        const cds = [90, 80, 70, 60, 50];
        this.cooldown = this.scaleByLevel(cds);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const dir   = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z).normalize();

        console.log(`🦅 [Ashe] E: Hawkshot! (Lv ${this.level})`);

        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 800, 1600, 'triangle', 0.5, 0.4);
        }

        // Mechanical hawk visual
        const hawkGroup = new THREE.Group();

        const bodyGeo = new THREE.ConeGeometry(0.15, 0.5, 8);
        bodyGeo.rotateX(Math.PI / 2);
        const hawkMat = new THREE.MeshStandardMaterial({ color: '#a78bfa', emissive: '#7c3aed', emissiveIntensity: 1.5 });
        const body = new THREE.Mesh(bodyGeo, hawkMat);
        hawkGroup.add(body);

        // Wings
        const wingGeo = new THREE.BoxGeometry(0.8, 0.04, 0.3);
        const leftWing  = new THREE.Mesh(wingGeo, hawkMat);
        const rightWing = new THREE.Mesh(wingGeo, hawkMat);
        leftWing.position.set(-0.4, 0, 0);
        rightWing.position.set(0.4, 0, 0);
        hawkGroup.add(leftWing, rightWing);

        // Glow eye
        const eyeGeo = new THREE.SphereGeometry(0.05, 6, 6);
        const eyeMat = new THREE.MeshBasicMaterial({ color: '#00eeff' });
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(0, 0.06, -0.22);
        body.add(eye);

        const angle = Math.atan2(dir.x, dir.z);
        hawkGroup.rotation.y = angle;

        projectileSystem.spawn({
            mesh: hawkGroup,
            startPos: new THREE.Vector3(myPos.x, myPos.y + 1.2, myPos.z),
            dir, speed: 14,
            maxRange: this.range,
            team: this.owner.team,
            damage: 0, // Hawkshot deals no damage but could be extended
            radius: 0.4,
            onHit: (target) => {
                // Reveal target team – just announce it for now
                console.log(`🦅 [Hawkshot] Spotted: ${target.name}!`);
                if (window.vfxManager) {
                    const tp = target.body ? target.body.position : target.mesh.position;
                    window.vfxManager.spawnBurst(tp.x, tp.y + 0.5, tp.z, 20, 'lightning');
                }
            }
        });
        return true;
    }
}

// ─── R: Enchanted Crystal Arrow ───────────────────────────────────────────────
export class EnchantedArrowSkill extends Skill {
    constructor(owner) {
        super('Enchanted Crystal Arrow', owner, { cooldown: 80.0, manaCost: 100, range: 40, maxLevel: 3 });
    }

    cast(targetPos, projectileSystem) {
        if (!super.cast(targetPos)) return false;

        const cds        = [80, 65, 50];
        const stunDurs   = [1.5, 2.0, 2.5];
        const damages    = [150, 250, 350];
        this.cooldown = this.scaleByLevel(cds);
        const stunDuration = this.scaleByLevel(stunDurs);
        const damage       = this.scaleByLevel(damages);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const dir   = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z).normalize();

        console.log(`❄️ [Ashe] R: Enchanted Crystal Arrow! ${stunDuration}s stun (Lv ${this.level})`);

        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 300, 900, 'sawtooth', 0.7, 0.7);
        }

        if (window.cameraFollow && typeof window.cameraFollow.shake === 'function') {
            window.cameraFollow.shake(0.5, 0.45);
        }

        const arrowGeo = new THREE.ConeGeometry(0.5, 2.0, 8);
        arrowGeo.rotateX(Math.PI / 2);
        const arrowMat = new THREE.MeshStandardMaterial({ color: '#a5f3fc', emissive: '#0891b2', roughness: 0.2 });
        const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);

        const arrowProj = projectileSystem.spawn({
            mesh: arrowMesh,
            startPos: new THREE.Vector3(myPos.x, myPos.y + 0.8, myPos.z),
            dir, speed: 20,
            maxRange: this.range,
            team: this.owner.team,
            damage,
            radius: 0.7,
            onHit: (target) => {
                const prevSpeedFactor = target.movementSpeedFactor || 1.0;
                target.movementSpeedFactor = 0.0;
                const dmg = target.takeDamage(damage, 'MAGICAL', this.owner);
                console.log(`❄️ [Hit] Enchanted Arrow struck ${target.name} for ${dmg} & STUNNED ${stunDuration}s!`);

                const tp = target.body ? target.body.position : target.mesh.position;
                if (window.vfxManager) {
                    window.vfxManager.spawnBurst(tp.x, tp.y, tp.z, 40, 'lightning');
                }
                if (window.nebulaVFXManager) {
                    window.nebulaVFXManager.spawnAsheRImpact(tp);
                }
                if (window.soundGenerator) {
                    window.soundGenerator.generateExplosion(tp, 1.3);
                }

                setTimeout(() => {
                    if (target && !target.isDead) target.movementSpeedFactor = prevSpeedFactor;
                }, stunDuration * 1000);
            }
        });

        if (window.nebulaVFXManager) {
            window.nebulaVFXManager.attachFrostTrail(arrowProj, 2.5);
        }
        return true;
    }
}

// ─── Ashe Hero Class ──────────────────────────────────────────────────────────
export class Ashe extends Hero {
    constructor(id, name, config = {}) {
        config.attackRange = 6.0;
        config.entityRadius = 0.45;
        super(id, name, config);

        this.projectileSystem = config.projectileSystem || null;
        this.attackSpeedMultiplier = 1.0;
        this.rangersFocusActive = false;

        console.log(`[Ashe Init] projectileSystem: ${!!this.projectileSystem}`);

        // Complete 4-skill kit
        this.skills = {
            Q: new RangersFocusSkill(this),
            W: new VolleySkill(this),
            E: new HawkshotSkill(this),
            R: new EnchantedArrowSkill(this)
        };
    }

    fireAutoAttack(target) {
        if (!this.projectileSystem) {
            const isCrit = Math.random() < 0.20;
            const dmg = isCrit ? this.state.ad * 2.0 : this.state.ad;
            target.takeDamage(dmg, 'PHYSICAL', this, isCrit);
            return;
        }

        const myPos    = this.body ? this.body.position : this.mesh.position;
        const targetPos = target.body ? target.body.position : target.mesh.position;
        const dir = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z).normalize();

        const isCrit = Math.random() < 0.20;
        const dmg = isCrit ? this.state.ad * 2.0 : this.state.ad;

        if (window.soundGenerator) {
            window.soundGenerator.generateAttackSound(myPos, 'ranged');
        }

        // Ranger's Focus: shoot a flurry of 3 smaller arrows on top
        const arrowCount = this.rangersFocusActive ? 3 : 1;

        for (let i = 0; i < arrowCount; i++) {
            const spread = (i - (arrowCount - 1) / 2) * 0.06;
            const arrowDir = new THREE.Vector3(dir.x + spread, 0, dir.z).normalize();

            const arrowGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.6, 6);
            arrowGeo.rotateX(Math.PI / 2);
            const arrowMat = new THREE.MeshBasicMaterial({ color: isCrit ? '#f59e0b' : '#e2e8f0' });
            const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);

            const arrowProj = this.projectileSystem.spawn({
                mesh: arrowMesh,
                startPos: new THREE.Vector3(myPos.x, myPos.y + 0.8, myPos.z),
                dir: arrowDir, speed: 18,
                maxRange: this.attackRange + 1.0,
                team: this.team,
                damage: i === 0 ? dmg : Math.floor(dmg * 0.4), // extra arrows deal less
                radius: 0.2,
                onHit: (t) => { t.takeDamage(i === 0 ? dmg : Math.floor(dmg * 0.4), 'PHYSICAL', this, isCrit); }
            });

            if (window.nebulaVFXManager) {
                window.nebulaVFXManager.attachFrostTrail(arrowProj, 0.75);
            }
        }
    }

    castQ() {
        if (this.skills.Q.isReady()) this.skills.Q.cast();
    }

    castW(targetPos) {
        if (this.skills.W.isReady() && this.projectileSystem) {
            this.castSkill(this.skills.W.castTime, () => {
                this.skills.W.cast(targetPos, this.projectileSystem);
            });
        }
    }

    castE(targetPos) {
        if (this.skills.E.isReady() && this.projectileSystem) {
            this.skills.E.cast(targetPos, this.projectileSystem);
        }
    }

    castR(targetPos) {
        if (this.skills.R.isReady() && this.projectileSystem) {
            this.castSkill(this.skills.R.castTime, () => {
                this.skills.R.cast(targetPos, this.projectileSystem);
            });
        }
    }
}
