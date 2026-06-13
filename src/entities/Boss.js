import * as THREE from 'three';
import { Monster } from './Monster.js';

export class Boss extends Monster {
    constructor(id, name, config = {}) {
        config.entityType = 'MONSTER';
        
        // Inject boss stats into statsConfig so GameState computes them correctly via getters
        config.statsConfig = config.statsConfig || {};
        config.statsConfig.baseHp          = config.maxHp        || 6000;
        config.statsConfig.baseAd          = config.ad           || 200;
        config.statsConfig.baseArmor       = config.armor        || 60;
        config.statsConfig.baseMr          = config.mr           || 60;
        config.statsConfig.baseAttackSpeed = config.attackSpeed  || 0.65;
        // Prevent level-based growth on boss
        config.statsConfig.growthHp = 0;
        config.statsConfig.growthAd = 0;
        config.statsConfig.growthArmor = 0;
        config.statsConfig.growthMr = 0;
        config.statsConfig.growthAttackSpeed = 0;
        
        super(id, name, config);

        // Set currentHp to full after state is initialized
        this.state.currentHp = this.state.maxHp;

        this.attackRange  = config.attackRange  || 5.0;
        this.entityRadius = config.entityRadius || 1.8;
    }


    _swing(target) {
        if (this.isDead || target.isDead) return;
        
        // Cooldown based on attack speed
        this.attackTimer = 1.0 / (this.state.attackSpeed || 0.65);

        // Enrage multiplier: lower health increases damage (up to 2.5x base damage)
        const hpRatio = this.state.currentHp / this.state.maxHp;
        const enrageMultiplier = 1.0 + (1.0 - hpRatio) * 1.5;
        const finalDamage = this.state.ad * enrageMultiplier;

        console.log(`🐉 [Boss ${this.name}] casts AOE Fire Slam! Enrage Multiplier: ${enrageMultiplier.toFixed(2)}`);

        if (window.soundGenerator) {
            const myPos = this._getPosition();
            window.soundGenerator.generateExplosion(myPos || targetPos, 1.35);
        }

        // Target position
        const targetPos = this._entityPos(target);
        if (!targetPos) return;

        // Visual AOE indicator (temporary expanding orange ring)
        if (this.mesh && this.mesh.parent) {
            const ringGeo = new THREE.RingGeometry(0.1, 4.0, 16);
            const ringMat = new THREE.MeshBasicMaterial({ color: '#f97316', side: THREE.DoubleSide, transparent: true, opacity: 0.7 });
            const ringMesh = new THREE.Mesh(ringGeo, ringMat);
            ringMesh.rotation.x = -Math.PI / 2;
            ringMesh.position.set(targetPos.x, 0.05, targetPos.z);
            this.mesh.parent.add(ringMesh);

            // Animate fadeout/expansion
            let timer = 0.4;
            const animate = () => {
                timer -= 0.02;
                ringMesh.scale.addScalar(0.08);
                ringMesh.material.opacity = timer / 0.4;
                if (timer > 0) {
                    requestAnimationFrame(animate);
                } else {
                    if (ringMesh.parent) ringMesh.parent.remove(ringMesh);
                    ringGeo.dispose();
                    ringMat.dispose();
                }
            };
            animate();
        }

        // Deal AOE damage to all players/minions within 4.0 units of the target position
        if (this.entityManager) {
            const hits = [];
            for (const entity of this.entityManager.entities.values()) {
                if (entity.isDead || entity.team === 'NEUTRAL' || entity.id === this.id) continue;

                const entPos = this._entityPos(entity);
                if (entPos) {
                    const dist = this._flatDist(targetPos, entPos);
                    if (dist <= 4.0) {
                        entity.takeDamage(finalDamage, 'PHYSICAL', this);
                        hits.push(entity.name);
                    }
                }
            }
            console.log(`🐉 [AOE Fire Slam] Hit entities: ${hits.join(', ')}`);
        }
    }

    die(killer = null) {
        if (this.isDead) return;
        super.die(killer);

        if (window.soundGenerator) {
            const myPos = this._getPosition();
            window.soundGenerator.generateExplosion(myPos || this.mesh.position, 2.0);
        }

        const slayingTeam = killer ? killer.team : 'BLUE';
        console.log(`📢 [Dragon Slain!] Team ${slayingTeam} secures the Dragon Buff!`);

        if (window.playMobaAnnouncement) {
            window.playMobaAnnouncement(
                "🔥 DRAGON SLAYED! 🔥",
                `Team ${slayingTeam} secured the Dragon Buff! (+30% Attack Speed & Move Speed)`,
                slayingTeam.toLowerCase()
            );
        }

        // Apply Dragon Buff to all alive heroes of the slaying team
        if (this.entityManager) {
            for (const entity of this.entityManager.entities.values()) {
                if (entity.entityType === 'HERO' && entity.team === slayingTeam && !entity.isDead) {
                    // Multiply active stats (30% increase)
                    entity.state.stats.attackSpeed *= 1.30;
                    entity.state.stats.moveSpeed *= 1.30;

                    // Re-calculate derived values
                    if (entity.state.baseStats) {
                        entity.state.stats.moveSpeed = Math.min(entity.state.stats.moveSpeed, 12); // Speed cap
                    }

                    if (window.announce) {
                        window.announce(`🔥 ${entity.name} gained DRAGON BUFF!`);
                    }

                    // Add a fire visual ring around the mesh
                    if (entity.mesh) {
                        const ringGeo = new THREE.RingGeometry(0.5, 0.65, 8);
                        const ringMat = new THREE.MeshBasicMaterial({ color: '#f97316', side: THREE.DoubleSide });
                        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
                        ringMesh.rotation.x = -Math.PI / 2;
                        ringMesh.position.y = 0.15;
                        entity.mesh.add(ringMesh);
                    }
                }
            }
        }
    }
}
