import * as THREE from 'three';
import { Hero } from './Hero.js';
import { Skill } from '../../skills/Skill.js';

// ─── Q: Steel Tempest ─────────────────────────────────────────────────────────
export class SteelTempestSkill extends Skill {
    constructor(owner) {
        super('Steel Tempest', owner, { cooldown: 5.0, manaCost: 0, range: 4.0, maxLevel: 5 });
        this.qStacks = 0;
    }

    cast(targetPos, projectileSystem, entityManager) {
        if (!super.cast(targetPos)) return false;

        const cds      = [5.0, 4.5, 4.0, 3.5, 3.0];
        const thrustDmg = [30,  45,  60,  75,  90 ];
        const tornadoDmg = [80, 120, 160, 200, 250];
        this.cooldown = this.scaleByLevel(cds);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const dir = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z).normalize();
        const visualAngle = Math.atan2(dir.x, dir.z);
        const bodyAngle = Math.atan2(-dir.x, -dir.z);
        this.owner._setBodyRotationY(bodyAngle);

        if (this.qStacks < 2) {
            const dmg = this.owner.state.ad + this.scaleByLevel(thrustDmg);
            console.log(`🗡️ [Yasuo] Q: Steel Tempest Thrust (Stack ${this.qStacks + 1}/3, Lv ${this.level})`);

            // Slash visual
            const lineGeo = new THREE.BoxGeometry(0.12, 0.12, 3.8);
            const lineMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.85 });
            const lineMesh = new THREE.Mesh(lineGeo, lineMat);
            lineMesh.position.copy(myPos);
            lineMesh.position.y += 0.6;
            lineMesh.position.addScaledVector(dir, 1.9);
            lineMesh.rotation.y = visualAngle;
            this.owner.scene.add(lineMesh);

            // Second swipe indicator
            const swipeGeo = new THREE.BoxGeometry(0.08, 0.08, 4.5);
            const swipeMat = new THREE.MeshBasicMaterial({ color: '#0ea5e9', transparent: true, opacity: 0.5 });
            const swipeMesh = new THREE.Mesh(swipeGeo, swipeMat);
            swipeMesh.position.copy(myPos);
            swipeMesh.position.y += 0.8;
            swipeMesh.position.addScaledVector(dir, 2.2);
            swipeMesh.rotation.y = visualAngle + 0.2;
            this.owner.scene.add(swipeMesh);

            if (window.nebulaVFXManager) {
                window.nebulaVFXManager.spawnYasuoQSlash(myPos, dir, 4.0);
            }
            if (window.soundGenerator) {
                window.soundGenerator.generateSkillSound(myPos, 500, 800, 'sawtooth', 0.12, 0.7);
            }

            setTimeout(() => {
                this.owner.scene.remove(lineMesh); lineGeo.dispose(); lineMat.dispose();
                this.owner.scene.remove(swipeMesh); swipeGeo.dispose(); swipeMat.dispose();
            }, 160);

            // Melee hit check
            let hitTarget = false;
            for (const enemy of entityManager.getEntities()) {
                if (enemy.isDead || enemy.team === this.owner.team) continue;
                const ep  = enemy.body ? enemy.body.position : enemy.mesh.position;
                const toE = new THREE.Vector3(ep.x - myPos.x, 0, ep.z - myPos.z);
                const dist = toE.length();
                if (dist <= 4.2 && dir.dot(toE.normalize()) > 0.8) {
                    enemy.takeDamage(dmg, 'PHYSICAL', this.owner);
                    hitTarget = true;
                }
            }
            if (hitTarget) this.qStacks++;
        } else {
            // Q3: Tornado
            const dmg = this.owner.state.ad + this.scaleByLevel(tornadoDmg);
            console.log(`🌪️ [Yasuo] Q3: Gathering Storm — Tornado! (Lv ${this.level})`);
            this.qStacks = 0;

            if (window.soundGenerator) {
                window.soundGenerator.generateWindSwoosh(myPos, 0.9, 0.95);
            }

            const tornGeo = new THREE.CylinderGeometry(0.2, 1.0, 2.0, 12);
            const tornMat = new THREE.MeshStandardMaterial({
                color: '#a5f3fc', emissive: '#0284c7', transparent: true, opacity: 0.55, roughness: 0.4
            });
            const tornMesh = new THREE.Mesh(tornGeo, tornMat);

            const tornProj = projectileSystem.spawn({
                mesh: tornMesh,
                startPos: new THREE.Vector3(myPos.x, myPos.y + 0.6, myPos.z),
                dir, speed: 12,
                maxRange: 14.0,
                team: this.owner.team,
                damage: dmg,
                radius: 1.0,
                onHit: (target) => {
                    const prevY = target.meshOffset ? target.meshOffset.y : 0;
                    target.movementSpeedFactor = 0.0;
                    target.isKnockedUp = true;
                    
                    const tp = target.body ? target.body.position : target.mesh.position;
                    if (window.soundGenerator) {
                        window.soundGenerator.generateSkillSound(tp, 150, 900, 'triangle', 0.45, 0.5);
                    }
                    let elapsed = 0;
                    const intv = setInterval(() => {
                        elapsed += 0.05;
                        if (elapsed < 0.6) {
                            if (target.meshOffset) target.meshOffset.y = prevY + elapsed * 3.5;
                        } else if (elapsed < 1.2) {
                            if (target.meshOffset) target.meshOffset.y = prevY + (1.2 - elapsed) * 3.5;
                        } else {
                            clearInterval(intv);
                            if (target.meshOffset) target.meshOffset.y = prevY;
                            target.movementSpeedFactor = 1.0;
                            target.isKnockedUp = false;
                        }
                    }, 50);
                    target.takeDamage(dmg, 'PHYSICAL', this.owner);
                }
            });

            if (window.nebulaVFXManager) {
                window.nebulaVFXManager.attachYasuoTornadoVFX(tornProj);
            }
        }
        return true;
    }
}

// ─── W: Wind Wall ─────────────────────────────────────────────────────────────
export class WindWallSkill extends Skill {
    constructor(owner) {
        super('Wind Wall', owner, { cooldown: 30.0, manaCost: 0, range: 0, maxLevel: 5 });
    }

    cast() {
        if (!super.cast()) return false;

        const cds  = [30, 27, 24, 21, 18];
        const sizes = [4.0, 4.5, 5.0, 5.5, 6.0];
        this.cooldown = this.scaleByLevel(cds);
        const wallWidth = this.scaleByLevel(sizes);
        const duration  = 4.0;

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const facing = this.owner.mesh ? -this.owner.mesh.rotation.y : 0;
        const forward = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing));
        const wallPos  = new THREE.Vector3(myPos.x + forward.x * 2.0, 0, myPos.z + forward.z * 2.0);

        console.log(`💨 [Yasuo] W: Wind Wall! Width ${wallWidth}m for ${duration}s (Lv ${this.level})`);

        if (window.soundGenerator) {
            window.soundGenerator.generateWindSwoosh(wallPos, 1.2, 0.75);
        }

        // Visual wall
        const geo = new THREE.BoxGeometry(wallWidth, 2.0, 0.12);
        const mat = new THREE.MeshStandardMaterial({
            color: '#bae6fd', emissive: '#0ea5e9', emissiveIntensity: 1.2,
            transparent: true, opacity: 0.45, side: THREE.DoubleSide
        });
        const wall = new THREE.Mesh(geo, mat);
        wall.position.copy(wallPos);
        wall.position.y = 1.0;
        wall.rotation.y = facing;

        if (window.nebulaVFXManager) {
            window.nebulaVFXManager.spawnYasuoWindWall(wallPos, forward, duration);
        }

        // Particle wisps on wall
        const wipGeo = new THREE.BufferGeometry();
        const wipPos = new Float32Array(40 * 3);
        for (let i = 0; i < 40; i++) {
            wipPos[i*3]   = (Math.random() - 0.5) * wallWidth;
            wipPos[i*3+1] = Math.random() * 2.0;
            wipPos[i*3+2] = 0;
        }
        wipGeo.setAttribute('position', new THREE.BufferAttribute(wipPos, 3));
        const wipMat = new THREE.PointsMaterial({ color: '#7dd3fc', size: 0.14, transparent: true, opacity: 0.8, depthWrite: false });
        const wisps = new THREE.Points(wipGeo, wipMat);
        wall.add(wisps);

        const scene = this.owner.scene;
        if (scene) {
            scene.add(wall);

            // Register as an active wind wall for projectile blocking
            if (!window.windWalls) window.windWalls = [];
            const wallEntry = { mesh: wall, pos: wallPos.clone(), rotation: facing, width: wallWidth, height: 2.0, expiry: Date.now() + duration * 1000 };
            window.windWalls.push(wallEntry);

            // Animate wisps
            let elapsed = 0;
            const animWisps = () => {
                if (!wall.parent) return;
                elapsed += 1/60;
                const arr = wisps.geometry.attributes.position.array;
                for (let i = 0; i < 40; i++) {
                    arr[i*3+1] += 0.03;
                    if (arr[i*3+1] > 2.0) arr[i*3+1] = 0;
                }
                wisps.geometry.attributes.position.needsUpdate = true;
                if (elapsed < duration) requestAnimationFrame(animWisps);
            };
            animWisps();

            setTimeout(() => {
                scene.remove(wall);
                geo.dispose(); mat.dispose(); wipGeo.dispose(); wipMat.dispose();
                if (window.windWalls) {
                    const idx = window.windWalls.indexOf(wallEntry);
                    if (idx !== -1) window.windWalls.splice(idx, 1);
                }
                console.log(`💨 [Yasuo] Wind Wall expired.`);
            }, duration * 1000);
        }

        return true;
    }
}

// ─── E: Sweeping Blade ────────────────────────────────────────────────────────
export class SweepingBladeSkill extends Skill {
    constructor(owner) {
        super('Sweeping Blade', owner, { cooldown: 0.5, manaCost: 0, range: 5.5, maxLevel: 5 });
    }

    cast(targetEntity) {
        if (!targetEntity || targetEntity.isDead || targetEntity.team === this.owner.team) {
            console.log('❌ [Yasuo E] Must select an active enemy target!');
            return false;
        }
        if (!super.cast(targetEntity)) return false;

        const cds     = [0.5, 0.48, 0.45, 0.42, 0.40];
        const dmgBonus = [30,  45,   60,   80,   100 ];
        this.cooldown = this.scaleByLevel(cds);

        const myPos     = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const targetPos  = targetEntity.body ? targetEntity.body.position : targetEntity.mesh.position;
        const dx = targetPos.x - myPos.x, dz = targetPos.z - myPos.z;
        const dist = Math.sqrt(dx*dx + dz*dz);

        if (dist > this.range) { console.log('❌ [Yasuo E] Target out of range!'); return false; }

        console.log(`💨 [Yasuo] E: Sweeping Blade through ${targetEntity.name}! (Lv ${this.level})`);

        if (window.soundGenerator) {
            window.soundGenerator.generateWindSwoosh(myPos, 0.25, 0.6);
        }

        const dir = new THREE.Vector3(dx, 0, dz).normalize();
        this.owner._yasuoEDmgBonus = this.scaleByLevel(dmgBonus);
        this.owner.startDash(dir, 4.8, targetEntity);

        if (window.nebulaVFXManager) {
            window.nebulaVFXManager.spawnYasuoDashTrail(this.owner, 0.22);
        }
        return true;
    }
}

// ─── R: Last Breath ───────────────────────────────────────────────────────────
export class LastBreathSkill extends Skill {
    constructor(owner) {
        super('Last Breath', owner, { cooldown: 80.0, manaCost: 0, range: 12, maxLevel: 3 });
    }

    cast(targetPos, projectileSystem, entityManager) {
        if (!super.cast()) return false;

        const cds     = [80, 60, 40];
        const damages = [200, 300, 400];
        this.cooldown = this.scaleByLevel(cds);
        const dmg     = this.owner.state.ad * 1.5 + this.scaleByLevel(damages);

        // Find a knocked-up target near cursor (or any target if cinematic intro is active)
        let knockedTarget = null;
        let minDist = this.range;
        if (entityManager) {
            for (const ent of entityManager.getEntities()) {
                if (ent.isDead || ent.team === this.owner.team) continue;
                if (!ent.isKnockedUp && !window.cinematicIntroActive) continue;
                const ep  = ent.body ? ent.body.position : ent.mesh.position;
                const dx  = ep.x - targetPos.x, dz = ep.z - targetPos.z;
                const d   = Math.sqrt(dx*dx + dz*dz);
                if (d < minDist) { minDist = d; knockedTarget = ent; }
            }
        }

        if (!knockedTarget) {
            console.log(`🌬️ [Yasuo] R: No knocked-up targets nearby!`);
            this.timer = 0; // refund
            return false;
        }

        const tp = knockedTarget.body ? knockedTarget.body.position : knockedTarget.mesh.position;

        // Auto knock-up the target during cinematic intro to allow R visual execution
        if (window.cinematicIntroActive && !knockedTarget.isKnockedUp) {
            knockedTarget.isKnockedUp = true;
            const prevY = knockedTarget.meshOffset ? knockedTarget.meshOffset.y : 0;
            let elapsed = 0;
            const intv = setInterval(() => {
                elapsed += 0.05;
                if (elapsed < 0.6) {
                    if (knockedTarget.meshOffset) knockedTarget.meshOffset.y = prevY + elapsed * 3.5;
                } else if (elapsed < 1.2) {
                    if (knockedTarget.meshOffset) knockedTarget.meshOffset.y = prevY + (1.2 - elapsed) * 3.5;
                } else {
                    clearInterval(intv);
                    if (knockedTarget.meshOffset) knockedTarget.meshOffset.y = prevY;
                    knockedTarget.isKnockedUp = false;
                }
            }, 50);
        }

        console.log(`🌬️ [Yasuo] R: Last Breath on ${knockedTarget.name}! (Lv ${this.level})`);

        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(tp, 300, 1100, 'sawtooth', 0.8, 0.75);
            window.soundGenerator.generateExplosion(tp, 1.25);
        }

        if (window.cameraFollow && typeof window.cameraFollow.shake === 'function') {
            window.cameraFollow.shake(0.6, 0.5);
        }

        // Blink Yasuo to target
        if (this.owner.body) {
            this.owner.body.position.set(tp.x, tp.y, tp.z + 1.0);
        } else if (this.owner.mesh) {
            this.owner.mesh.position.set(tp.x, tp.y, tp.z + 1.0);
        }

        // Extend knock-up by 1s and deal damage
        knockedTarget.movementSpeedFactor = 0.0;

        if (window.nebulaVFXManager) {
            window.nebulaVFXManager.spawnYasuoRBurst(tp);
        }

        // Slash visual burst
        const scene = this.owner.scene;
        if (scene) {
            for (let i = 0; i < 4; i++) {
                const slashGeo = new THREE.BoxGeometry(0.06, 0.06, 3.5);
                const slashMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.9 });
                const slash = new THREE.Mesh(slashGeo, slashMat);
                slash.position.copy(tp);
                slash.position.y += 0.8;
                slash.rotation.y = (i / 4) * Math.PI * 2;
                scene.add(slash);
                setTimeout(() => { scene.remove(slash); slashGeo.dispose(); slashMat.dispose(); }, 400);
            }
        }

        setTimeout(() => {
            knockedTarget.takeDamage(dmg, 'PHYSICAL', this.owner);
            setTimeout(() => {
                if (knockedTarget && !knockedTarget.isDead) {
                    knockedTarget.movementSpeedFactor = 1.0;
                    knockedTarget.isKnockedUp = false;
                }
            }, 1000);
        }, 200);

        if (window.vfxManager) {
            window.vfxManager.spawnBurst(tp.x, tp.y + 1, tp.z, 30, 'lightning');
        }

        return true;
    }
}

// ─── Yasuo Hero Class ─────────────────────────────────────────────────────────
export class Yasuo extends Hero {
    constructor(id, name, config = {}) {
        config.attackRange = 1.35;
        config.entityRadius = 0.5;
        super(id, name, config);

        this.scene = config.scene || null;
        this.projectileSystem = config.projectileSystem || null;
        this.entityManager    = config.entityManager    || null;

        // Dash state
        this.isDashing = false;
        this.dashDir   = new THREE.Vector3();
        this.dashSpeed = 0;
        this.dashTimer = 0;
        this.dashTargetEntity = null;
        this._yasuoEDmgBonus  = 30;

        // Complete 4-skill kit
        this.skills = {
            Q: new SteelTempestSkill(this),
            W: new WindWallSkill(this),
            E: new SweepingBladeSkill(this),
            R: new LastBreathSkill(this)
        };
    }

    startDash(dir, distance, targetEntity) {
        this.isDashing = true;
        this.dashDir.copy(dir);
        this.dashTimer = 0.22;
        this.dashSpeed = distance / this.dashTimer;
        this.dashTargetEntity = targetEntity;
        this.navPath = [];
        this.targetEntity = null;
    }

    castQ(targetPos) {
        if (this.skills.Q.isReady() && this.projectileSystem && this.entityManager) {
            this.castSkill(this.skills.Q.castTime, () => {
                this.skills.Q.cast(targetPos, this.projectileSystem, this.entityManager);
            });
        }
    }

    castW() {
        if (this.skills.W.isReady()) {
            this.skills.W.cast();
        }
    }

    castE(targetEntity) {
        if (this.skills.E.isReady() && targetEntity) {
            this.skills.E.cast(targetEntity);
        }
    }

    castR(targetPos) {
        if (!this.skills.R.isReady()) return;
        // R requires a knocked-up target
        this.castSkill(0.15, () => {
            this.skills.R.cast(targetPos, this.projectileSystem, this.entityManager);
        });
    }

    update(dt) {
        if (this.isDead) return;

        if (this.isDashing) {
            this.dashTimer -= dt;
            if (this.body) {
                const limit = 38.0;
                const nextX = this.body.position.x + this.dashDir.x * this.dashSpeed * dt;
                const nextZ = this.body.position.z + this.dashDir.z * this.dashSpeed * dt;
                if (Math.abs(nextX) < limit && Math.abs(nextZ) < limit) {
                    this.body.velocity.x = this.dashDir.x * this.dashSpeed;
                    this.body.velocity.z = this.dashDir.z * this.dashSpeed;
                } else {
                    this.isDashing = false;
                    this.body.velocity.set(0, 0, 0);
                }
            }

            // Deal damage once target is close during dash
            if (this.dashTargetEntity && !this.dashTargetEntity.isDead) {
                const myPos = this.body ? this.body.position : this.mesh.position;
                const ep    = this.dashTargetEntity.body ? this.dashTargetEntity.body.position : this.dashTargetEntity.mesh.position;
                if (new THREE.Vector3(ep.x - myPos.x, 0, ep.z - myPos.z).length() < 1.5) {
                    const dmg = Math.floor(this.state.ad * 0.6 + this._yasuoEDmgBonus);
                    this.dashTargetEntity.takeDamage(dmg, 'PHYSICAL', this);
                    console.log(`💨 [Sweeping Blade] Dashed through ${this.dashTargetEntity.name} for ${dmg} dmg!`);
                    this.dashTargetEntity = null;
                }
            }

            if (this.dashTimer <= 0) {
                this.isDashing = false;
                if (this.body) this.body.velocity.set(0, 0, 0);
            }

            if (this.mesh && this.body) this.mesh.position.copy(this.body.position);
        }

        super.update(dt);
    }
}
