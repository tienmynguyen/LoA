import * as THREE from 'three';
import { Hero } from './Hero.js';
import { Skill } from '../../skills/Skill.js';

// ─── Q: Cơn Mưa Ngang Qua ──────────────────────────────────────────────────────
export class RainOfMelodiesSkill extends Skill {
    constructor(owner) {
        super('Cơn Mưa Ngang Qua', owner, { cooldown: 6.0, manaCost: 50, range: 10.0, maxLevel: 5 });
    }

    cast(targetPos, projectileSystem, entityManager) {
        if (!super.canCast()) return false;

        const cds = [6.0, 5.5, 5.0, 4.5, 4.0];
        const damages = [60, 90, 120, 150, 180];
        this.cooldown = this.scaleByLevel(cds);
        const dmg = this.scaleByLevel(damages) + this.owner.state.ad * 0.5;

        // Deduct mana & start CD
        this.owner.state.modifyMp(-this.manaCost);
        this.startCooldown();

        console.log(`🎶 [SonTung] Q: Cơn Mưa Ngang Qua! (Lv ${this.level})`);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(targetPos, 440, 880, 'triangle', 0.4, 0.5);
        }

        // Descending cylinder visual
        const rainGeo = new THREE.CylinderGeometry(2.5, 2.5, 6.0, 16);
        const rainMat = new THREE.MeshBasicMaterial({
            color: '#ec4899',
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide
        });
        const rainMesh = new THREE.Mesh(rainGeo, rainMat);
        rainMesh.position.copy(targetPos);
        rainMesh.position.y = 3.0; // falling from air
        this.owner.scene.add(rainMesh);

        // Splashing ring on ground
        const splashGeo = new THREE.RingGeometry(0.1, 2.5, 32);
        splashGeo.rotateX(-Math.PI / 2);
        const splashMat = new THREE.MeshBasicMaterial({ color: '#f43f5e', transparent: true, opacity: 0.8, side: THREE.DoubleSide });
        const splashMesh = new THREE.Mesh(splashGeo, splashMat);
        splashMesh.position.copy(targetPos);
        splashMesh.position.y = 0.08;
        this.owner.scene.add(splashMesh);

        // Fall animation
        let progress = 0;
        const interval = setInterval(() => {
            progress += 0.1;
            rainMesh.position.y = 3.0 - progress * 3.0;
            rainMat.opacity = 0.35 * (1.0 - progress);
            splashMesh.scale.set(progress, progress, progress);
            splashMat.opacity = 0.8 * (1.0 - progress);

            if (progress >= 1.0) {
                clearInterval(interval);
                this.owner.scene.remove(rainMesh); rainGeo.dispose(); rainMat.dispose();
                this.owner.scene.remove(splashMesh); splashGeo.dispose(); splashMat.dispose();
            }
        }, 30);

        // Apply instant damage and 2.0s slow in 2.5 unit radius
        if (entityManager) {
            for (const enemy of entityManager.getEntities()) {
                if (enemy.isDead || enemy.team === this.owner.team) continue;
                const ep = enemy.body ? enemy.body.position : enemy.mesh.position;
                const dist = new THREE.Vector3(ep.x - targetPos.x, 0, ep.z - targetPos.z).length();
                if (dist <= 2.6 + (enemy.entityRadius || 0.4)) {
                    enemy.takeDamage(dmg, 'MAGIC', this.owner);
                    enemy.movementSpeedFactor = 0.6; // 40% slow
                    setTimeout(() => {
                        if (enemy && !enemy.isDead) {
                            enemy.movementSpeedFactor = 1.0;
                        }
                    }, 2000);
                }
            }
        }

        return true;
    }
}

// ─── W: Muộn Rồi Mà Sao Còn ────────────────────────────────────────────────────
export class HeartbeatShieldSkill extends Skill {
    constructor(owner) {
        super('Muộn Rồi Mà Sao Còn', owner, { cooldown: 18.0, manaCost: 60, range: 0, maxLevel: 5 });
    }

    cast() {
        if (!super.canCast()) return false;

        const cds = [18.0, 16.5, 15.0, 13.5, 12.0];
        const shieldStrengths = [80, 120, 160, 200, 240];
        const heals = [15, 25, 35, 45, 55];
        this.cooldown = this.scaleByLevel(cds);
        const shieldVal = this.scaleByLevel(shieldStrengths) + this.owner.state.ad * 0.6;
        const healVal = this.scaleByLevel(heals);

        this.owner.state.modifyMp(-this.manaCost);
        this.startCooldown();

        this.owner.state.currentHp = Math.min(this.owner.state.maxHp, this.owner.state.currentHp + shieldVal * 0.5); // Give half shield value as heal instantly

        console.log(`💖 [SonTung] W: Muộn Rồi Mà Sao Còn! Shield & Speed buff (Lv ${this.level})`);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 523, 784, 'sine', 0.5, 0.6); // heartbeat pitch sound
        }

        // Pink neon bubble shield
        const duration = 3.0;
        const shieldGeo = new THREE.SphereGeometry(1.2, 16, 12);
        const shieldMat = new THREE.MeshStandardMaterial({
            color: '#ec4899',
            emissive: '#ec4899',
            emissiveIntensity: 1.0,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
        this.owner.scene.add(shieldMesh);

        // Buff speed
        const prevSpeedFactor = this.owner.movementSpeedFactor || 1.0;
        this.owner.movementSpeedFactor = prevSpeedFactor * 1.3;

        let elapsed = 0;
        const pulseIntv = setInterval(() => {
            elapsed += 0.25;
            if (this.owner.isDead || elapsed >= duration) {
                clearInterval(pulseIntv);
                this.owner.scene.remove(shieldMesh);
                shieldGeo.dispose();
                shieldMat.dispose();
                this.owner.movementSpeedFactor = prevSpeedFactor;
                return;
            }

            const cp = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
            shieldMesh.position.set(cp.x, cp.y + 0.9, cp.z);

            // Scale bubble slightly to represent pulse
            const scale = 1.0 + 0.1 * Math.sin(Date.now() * 0.01);
            shieldMesh.scale.set(scale, scale, scale);

            // Heal allies in 4.0 radius
            if (this.owner.entityManager) {
                for (const friend of this.owner.entityManager.getEntities()) {
                    if (friend.isDead || friend.team !== this.owner.team) continue;
                    const fp = friend.body ? friend.body.position : friend.mesh.position;
                    const dist = new THREE.Vector3(fp.x - cp.x, 0, fp.z - cp.z).length();
                    if (dist <= 4.0) {
                        friend.state.currentHp = Math.min(friend.state.maxHp, friend.state.currentHp + healVal * 0.25); // ticks
                    }
                }
            }
        }, 250);

        return true;
    }
}

// ─── E: Lạc Trôi ──────────────────────────────────────────────────────────────
export class PhantomSlideSkill extends Skill {
    constructor(owner) {
        super('Lạc Trôi', owner, { cooldown: 11.0, manaCost: 50, range: 6.5, maxLevel: 5 });
    }

    cast(targetPos, projectileSystem, entityManager) {
        if (!super.canCast()) return false;

        const cds = [11.0, 10.0, 9.0, 8.0, 7.0];
        const damages = [70, 110, 150, 190, 230];
        this.cooldown = this.scaleByLevel(cds);
        const dmg = this.scaleByLevel(damages) + this.owner.state.ad * 0.5;

        // Deduct mana & start CD
        this.owner.state.modifyMp(-this.manaCost);
        this.startCooldown();

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
        const dir = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z).normalize();
        const dist = this.range;

        // Clone left behind at start position
        const cloneGeo = new THREE.BoxGeometry(0.8, 1.8, 0.8);
        const cloneMat = new THREE.MeshBasicMaterial({ color: '#ec4899', transparent: true, opacity: 0.6 });
        const cloneMesh = new THREE.Mesh(cloneGeo, cloneMat);
        cloneMesh.position.copy(myPos);
        cloneMesh.position.y += 0.9;
        this.owner.scene.add(cloneMesh);

        // Slide/Dash forward
        const dest = new THREE.Vector3(myPos.x + dir.x * dist, 0.9, myPos.z + dir.z * dist);
        if (this.owner.body) {
            this.owner.body.position.copy(dest);
            this.owner.body.velocity.set(0, 0, 0);
        }
        if (this.owner.mesh) {
            this.owner.mesh.position.copy(dest);
        }

        console.log(`🌸 [SonTung] E: Lạc Trôi slide! Clone left behind (Lv ${this.level})`);

        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(dest, 600, 300, 'sawtooth', 0.3, 0.4);
        }

        // Clone countdown then explode
        setTimeout(() => {
            if (!cloneMesh.parent) return;

            // Explosion sound
            if (window.soundGenerator) {
                window.soundGenerator.generateExplosion(cloneMesh.position, 1.5);
            }

            // Explosion ring
            const expGeo = new THREE.RingGeometry(0.1, 3.0, 16);
            expGeo.rotateX(-Math.PI / 2);
            const expMat = new THREE.MeshBasicMaterial({ color: '#f43f5e', transparent: true, opacity: 0.9, side: THREE.DoubleSide });
            const exp = new THREE.Mesh(expGeo, expMat);
            exp.position.copy(cloneMesh.position);
            exp.position.y = 0.1;
            this.owner.scene.add(exp);

            let scale = 0.1;
            const ringIntv = setInterval(() => {
                scale += 0.2;
                exp.scale.set(scale, scale, scale);
                expMat.opacity = 0.9 * (1.0 - scale / 3.0);
                if (scale >= 3.0) {
                    clearInterval(ringIntv);
                    this.owner.scene.remove(exp);
                    expGeo.dispose();
                    expMat.dispose();
                }
            }, 20);

            // Silence and damage nearby enemies
            if (entityManager) {
                for (const enemy of entityManager.getEntities()) {
                    if (enemy.isDead || enemy.team === this.owner.team) continue;
                    const ep = enemy.body ? enemy.body.position : enemy.mesh.position;
                    const cpos = cloneMesh.position;
                    const distance = new THREE.Vector3(ep.x - cpos.x, 0, ep.z - cpos.z).length();
                    if (distance <= 3.2 + (enemy.entityRadius || 0.4)) {
                        enemy.takeDamage(dmg, 'MAGIC', this.owner);
                        
                        // Silence: disable skill casting
                        enemy.isSilenced = true;
                        console.log(`🙊 [SonTung] Silenced enemy ${enemy.name}`);
                        setTimeout(() => {
                            if (enemy) enemy.isSilenced = false;
                        }, 1500);
                    }
                }
            }

            this.owner.scene.remove(cloneMesh);
            cloneGeo.dispose();
            cloneMat.dispose();

        }, 1200);

        return true;
    }
}

// ─── R: Hãy Trao Cho Anh ───────────────────────────────────────────────────────
export class GoldenConcertSkill extends Skill {
    constructor(owner) {
        super('Hãy Trao Cho Anh', owner, { cooldown: 100.0, manaCost: 100, range: 0, maxLevel: 3, castTime: 3.0 });
    }

    cast(targetPos, projectileSystem, entityManager) {
        if (!super.canCast()) return false;

        const cds = [100.0, 90.0, 80.0];
        const damages = [40, 60, 80];
        this.cooldown = this.scaleByLevel(cds);
        const tickDmg = this.scaleByLevel(damages) + this.owner.state.ad * 0.2;

        // Deduct mana & start CD
        this.owner.state.modifyMp(-this.manaCost);
        this.startCooldown();

        console.log(`🎤 [SonTung] R: Hãy Trao Cho Anh! Neon concert active! (Lv ${this.level})`);

        const myPos = this.owner.body ? this.owner.body.position : this.owner.mesh.position;

        // Sound generator play beat
        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 440, 880, 'sawtooth', 0.8, 1.2);
            setTimeout(() => {
                if (!this.owner.isDead) window.soundGenerator.generateSkillSound(myPos, 554, 1108, 'sawtooth', 0.8, 0.8);
            }, 800);
            setTimeout(() => {
                if (!this.owner.isDead) window.soundGenerator.generateSkillSound(myPos, 659, 1318, 'sawtooth', 0.8, 0.8);
            }, 1600);
        }

        // Concert visual spotlights & golden rings
        const concertRings = [];
        const ringCount = 3;
        for (let i = 0; i < ringCount; i++) {
            const rGeo = new THREE.RingGeometry(0.1, 7.0, 32);
            rGeo.rotateX(-Math.PI / 2);
            const rMat = new THREE.MeshBasicMaterial({
                color: '#eab308',
                transparent: true,
                opacity: 0.15 * (i + 1),
                side: THREE.DoubleSide,
                depthWrite: false
            });
            const ring = new THREE.Mesh(rGeo, rMat);
            ring.position.copy(myPos);
            ring.position.y = 0.08 + i * 0.05;
            this.owner.scene.add(ring);
            concertRings.push({ mesh: ring, geo: rGeo, mat: rMat, baseOpacity: 0.15 * (i + 1) });
        }

        // Spotlight beam (tall yellow cylinder)
        const spotGeo = new THREE.CylinderGeometry(1.5, 5.0, 10.0, 16, 1, true);
        const spotMat = new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.25, side: THREE.DoubleSide });
        const spotMesh = new THREE.Mesh(spotGeo, spotMat);
        spotMesh.position.copy(myPos);
        spotMesh.position.y = 5.0;
        this.owner.scene.add(spotMesh);

        let elapsed = 0;
        const duration = 3000;
        const tickIntv = setInterval(() => {
            elapsed += 250;
            if (this.owner.isDead || elapsed >= duration) {
                clearInterval(tickIntv);
                
                // Clean up
                this.owner.scene.remove(spotMesh); spotGeo.dispose(); spotMat.dispose();
                concertRings.forEach(r => {
                    this.owner.scene.remove(r.mesh);
                    r.geo.dispose();
                    r.mat.dispose();
                });
                return;
            }

            const cp = this.owner.body ? this.owner.body.position : this.owner.mesh.position;
            spotMesh.position.copy(cp);
            spotMesh.position.y = 5.0;
            spotMesh.rotation.y += 0.08;

            // Pulse rings
            concertRings.forEach((r, idx) => {
                r.mesh.position.copy(cp);
                r.mesh.position.y = 0.08 + idx * 0.05;
                const scale = 0.3 + 0.7 * Math.sin(Date.now() * 0.006 + idx);
                r.mesh.scale.set(scale, scale, scale);
            });

            // Damage and drag enemies in range 7.0
            if (entityManager) {
                for (const enemy of entityManager.getEntities()) {
                    if (enemy.isDead || enemy.team === this.owner.team) continue;
                    const ep = enemy.body ? enemy.body.position : enemy.mesh.position;
                    const diff = new THREE.Vector3().subVectors(cp, ep);
                    const dist = diff.length();

                    if (dist <= 7.2 + (enemy.entityRadius || 0.4)) {
                        // Tick damage
                        enemy.takeDamage(tickDmg * 0.5, 'MAGIC', this.owner); // half dmg per tick (250ms)

                        // Charm effect: Slow and drag towards center
                        diff.y = 0;
                        diff.normalize();
                        if (enemy.body) {
                            enemy.body.position.addScaledVector(diff, 0.4); // pull inward
                        } else {
                            enemy.mesh.position.addScaledVector(diff, 0.4);
                        }
                        enemy.movementSpeedFactor = 0.5; // slow
                        setTimeout(() => {
                            if (enemy && !enemy.isDead) enemy.movementSpeedFactor = 1.0;
                        }, 500);
                    }
                }
            }

        }, 250);

        return true;
    }
}

// ─── SonTung Hero Class ────────────────────────────────────────────────────────
export class SonTung extends Hero {
    constructor(id, name, config = {}) {
        super(id, name, config);

        this.skills = {
            Q: new RainOfMelodiesSkill(this),
            W: new HeartbeatShieldSkill(this),
            E: new PhantomSlideSkill(this),
            R: new GoldenConcertSkill(this)
        };
    }

    castQ(targetPos) {
        if (this.skills.Q.isReady()) {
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

    castE(targetPos) {
        if (this.skills.E.isReady()) {
            this.skills.E.cast(targetPos, this.projectileSystem, this.entityManager);
        }
    }

    castR(targetPos) {
        if (this.skills.R.isLearned() && this.skills.R.isReady()) {
            this.castSkill(this.skills.R.castTime, () => {
                this.skills.R.cast(targetPos, this.projectileSystem, this.entityManager);
            });
        } else if (!this.skills.R.isLearned()) {
            console.log(`[SonTung] R: Hãy Trao Cho Anh not yet learned!`);
        }
    }
}
