import * as THREE from 'three';
import { BaseEntity } from './BaseEntity.js';

export class Structure extends BaseEntity {
    constructor(id, name, config = {}) {
        config.entityType = 'TOWER';
        super(id, name, config);

        this.attackRange = config.attackRange || 8.0;
        this.attackCooldown = config.attackCooldown || 1.5; // seconds
        this.attackTimer = 0;
        this.projectileSystem = config.projectileSystem || null;
        this.entityManager = config.entityManager || null;
        
        // Rewards for destroying objective
        this.goldReward = config.goldReward || 300;
        this.xpReward = config.xpReward || 150;
        
        // Hitbox radius for attack stop threshold
        this.entityRadius = config.entityRadius ?? 1.5;
    }

    update(dt) {
        if (this.isDead) return;

        super.update(dt);

        // Animate floating rotating tower crystal
        if (this.mesh) {
            const crystal = this.mesh.getObjectByName('tower_crystal');
            if (crystal) {
                crystal.rotation.y += dt * 1.5;
                // Subtle hover up/down using a simple sine wave based on time
                const time = Date.now() * 0.003;
                crystal.position.y = (this.mesh.userData.height || 5.0) / 2 + 0.45 + Math.sin(time) * 0.12;
            }

            // Animate floating rotating Nexus core
            const nexusCore = this.mesh.getObjectByName('nexus_core');
            if (nexusCore) {
                nexusCore.rotation.y += dt * 0.8;
                nexusCore.rotation.x += dt * 0.4;
                const time = Date.now() * 0.002;
                nexusCore.position.y = 3.2 + Math.sin(time) * 0.2;
            }
        }

        if (this.attackTimer > 0) {
            this.attackTimer -= dt;
        }

        // Target acquisition & attack logic
        if (this.attackTimer <= 0) {
            const target = this._findTarget();
            if (target) {
                this.fireAttack(target);
                this.attackTimer = this.attackCooldown;
            }
        }
    }

    _findTarget() {
        if (!this.entityManager) return null;

        const myPos = this.mesh.position;
        let bestTarget = null;
        let bestDist = this.attackRange;
        let bestIsMinion = false;

        for (const entity of this.entityManager.entities.values()) {
            if (entity.isDead || entity.team === this.team || entity.id === this.id) {
                continue;
            }
            if (entity.entityType !== 'MINION' && entity.entityType !== 'HERO') {
                continue;
            }

            const targetPos = entity.mesh.position;
            const dx = targetPos.x - myPos.x;
            const dz = targetPos.z - myPos.z;
            const dist = Math.sqrt(dx * dx + dz * dz);

            if (dist <= this.attackRange) {
                const isMinion = (entity.entityType === 'MINION');
                if (!bestTarget) {
                    bestTarget = entity;
                    bestDist = dist;
                    bestIsMinion = isMinion;
                } else {
                    // Minion has higher priority than Hero
                    if (isMinion && !bestIsMinion) {
                        bestTarget = entity;
                        bestDist = dist;
                        bestIsMinion = true;
                    } else if (isMinion === bestIsMinion) {
                        // Same priority: select the closer one
                        if (dist < bestDist) {
                            bestTarget = entity;
                            bestDist = dist;
                        }
                    }
                }
            }
        }

        // If our current target is still valid, alive, and within range,
        // we keep targeting it unless a higher-priority minion is now in range
        // while we are currently targeting a hero.
        if (this.targetEntity && !this.targetEntity.isDead && this._isWithinRange(this.targetEntity)) {
            const currentIsMinion = (this.targetEntity.entityType === 'MINION');
            if (currentIsMinion || (!currentIsMinion && !bestIsMinion)) {
                return this.targetEntity;
            }
        }

        this.targetEntity = bestTarget;
        return bestTarget;
    }

    _isWithinRange(entity) {
        const myPos = this.mesh.position;
        const targetPos = entity.mesh.position;
        const dx = targetPos.x - myPos.x;
        const dz = targetPos.z - myPos.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        return dist <= this.attackRange;
    }

    fireAttack(target) {
        if (!this.projectileSystem) {
            // Fallback: direct damage
            target.takeDamage(this.state.ad, 'PHYSICAL', this);
            return;
        }

        const myPos = this.mesh.position;
        const targetPos = target.mesh.position;
        const dir = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z).normalize();

        console.log(`🏰 [Tower ${this.name}] attacks ${target.name}!`);

        // Tower projectile visual: glowing yellow sphere
        const projGeo = new THREE.SphereGeometry(0.3, 8, 8);
        const projMat = new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.9 });
        const projMesh = new THREE.Mesh(projGeo, projMat);

        const proj = this.projectileSystem.spawn({
            mesh: projMesh,
            startPos: new THREE.Vector3(myPos.x, myPos.y + 2.0, myPos.z), // Spawn from top of tower
            dir: dir,
            speed: 12,
            maxRange: this.attackRange + 1.0,
            team: this.team,
            damage: this.state.ad,
            radius: 0.3
        });

        if (window.nebulaVFXManager) {
            window.nebulaVFXManager.attachTowerShotVFX(proj, this.team);
        }
    }

    die(killer = null) {
        if (this.isDead) return;
        super.die(killer);

        const pos = this.body ? this.body.position : this.mesh.position;
        if (window.soundGenerator) {
            window.soundGenerator.generateExplosion(pos, 1.4);
        }

        const rewardingTeam = this.team === 'BLUE' ? 'RED' : 'BLUE';
        
        console.log(`📢 [Tower destroyed!] Team ${rewardingTeam} is awarded global gold.`);
        
        // Announce globally
        if (window.playMobaAnnouncement) {
            window.playMobaAnnouncement("🏰 Tower Destroyed! 🏰", `Team ${rewardingTeam} receives global gold & XP rewards!`, rewardingTeam.toLowerCase());
        } else if (window.announce) {
            window.announce(`🏰 [Objective] ${this.name} has been destroyed! Team ${rewardingTeam} receives global rewards!`);
        }

        // Award rewards to all heroes on the killer's team
        if (this.entityManager) {
            for (const entity of this.entityManager.entities.values()) {
                if (entity.entityType === 'HERO' && entity.team === rewardingTeam) {
                    entity.state.addGold(this.goldReward);
                    entity.state.addExperience(this.xpReward);
                    console.log(`Awarded ${this.goldReward} gold to ${entity.name}`);
                }
            }
        }
    }
}
