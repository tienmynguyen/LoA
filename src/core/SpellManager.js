import * as THREE from 'three';
import { SummonerSpell } from '../skills/SummonerSpell.js';

export class SpellManager {
    constructor(config = {}) {
        this.pathfinder = config.pathfinder;
        this.navZoneId = config.navZoneId;
        this.entityManager = config.entityManager;
        this.scene = config.scene;

        // Create summoner spells using the framework class
        this.spells = {
            D: new SummonerSpell('Flash', null, { cooldown: 15.0, key: 'D' }),
            F: new SummonerSpell('Heal', null, { cooldown: 20.0, key: 'F' })
        };

        // Attach the cast functions
        this.spells.D.castFn = (hero, targetPos, cfg) => this._castFlash(hero, targetPos, cfg);
        this.spells.F.castFn = (hero, targetPos, cfg) => this._castHeal(hero, targetPos, cfg);
    }

    update(dt) {
        this.spells.D.update(dt);
        this.spells.F.update(dt);
    }

    castSpell(key, hero, targetPos) {
        const spell = this.spells[key];
        if (spell) {
            spell.owner = hero; // Bind owner dynamically
            return spell.cast(targetPos, {
                pathfinder: this.pathfinder,
                navZoneId: this.navZoneId,
                entityManager: this.entityManager,
                scene: this.scene
            });
        }
        return false;
    }

    _castFlash(hero, targetPos, cfg) {
        const myPos = hero.body ? hero.body.position : hero.mesh.position;
        if (!myPos) return false;

        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 400, 1000, 'triangle', 0.22, 0.5);
        }

        // 1. Calculate direction towards raycasted mouse position
        const dir = new THREE.Vector3(targetPos.x - myPos.x, 0, targetPos.z - myPos.z).normalize();
        const flashDistance = 6.0; // Max teleport range limit

        // 2. Compute potential flash destination
        const destPos = new THREE.Vector3().copy(myPos).addScaledVector(dir, flashDistance);

        // 3. Check collision with NavMesh to ensure we do not land inside walls/obstacles
        let finalPos = destPos;
        if (cfg.pathfinder && cfg.navZoneId) {
            try {
                // Get the navmesh navigation group corresponding to current position
                const groupID = cfg.pathfinder.getGroup(cfg.navZoneId, myPos);
                
                // Project destination point back onto the closest valid walkable node in that group
                const closestPoint = cfg.pathfinder.getClosestPathPoint(destPos, cfg.navZoneId, groupID);
                if (closestPoint) {
                    // Valid node found: clamp destination safely on the navmesh boundary
                    finalPos = closestPoint;
                }
            } catch (e) {
                console.warn("NavMesh check failed during Flash, using fallback: ", e);
            }
        }

        console.log(`✨ [Summoner Spell] Flash casted from (${myPos.x.toFixed(1)}, ${myPos.z.toFixed(1)}) to (${finalPos.x.toFixed(1)}, ${finalPos.z.toFixed(1)})`);

        // Teleport effects: cylinder trace at start
        this._spawnFlashVisual(myPos, cfg.scene, '#22d3ee');
        
        // Update physics body and mesh position
        if (hero.body) {
            hero.body.position.set(finalPos.x, finalPos.y, finalPos.z);
            hero.body.velocity.set(0, 0, 0);
        }
        if (hero.mesh) {
            hero.mesh.position.copy(finalPos);
        }

        // Teleport effects: cylinder trace at destination
        this._spawnFlashVisual(finalPos, cfg.scene, '#22d3ee');

        if (window.announce) {
            window.announce(`⚡ Flash!`);
        }
        return true;
    }

    _castHeal(hero, targetPos, cfg) {
        const myPos = hero.body ? hero.body.position : hero.mesh.position;
        if (!myPos) return false;

        console.log(`💚 [Summoner Spell] Heal casted!`);

        if (window.soundGenerator) {
            window.soundGenerator.generateSkillSound(myPos, 350, 700, 'sine', 0.4, 0.65);
        }

        const healRange = 6.0;
        const healPercent = 0.15; // 15% Max HP

        // Heal player and friendly entities in range
        if (cfg.entityManager) {
            for (const entity of cfg.entityManager.entities.values()) {
                if (entity.isDead || entity.team !== hero.team) continue;

                const entPos = entity.body ? entity.body.position : entity.mesh.position;
                if (entPos) {
                    const dist = Math.sqrt((entPos.x - myPos.x) ** 2 + (entPos.z - myPos.z) ** 2);
                    if (dist <= healRange) {
                        const amount = entity.state.maxHp * healPercent;
                        entity.state.modifyHp(amount);
                        
                        // Spawn a quick healing green ring around the entity
                        this._spawnHealVisual(entPos, cfg.scene);
                    }
                }
            }
        }

        if (window.announce) {
            window.announce(`💚 Heal!`);
        }
        return true;
    }

    _spawnFlashVisual(pos, scene, color) {
        if (!scene) return;
        const geo = new THREE.CylinderGeometry(0.5, 0.5, 2.0, 8);
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 });
        const cyl = new THREE.Mesh(geo, mat);
        cyl.position.set(pos.x, 1.0, pos.z);
        scene.add(cyl);

        let timer = 0.2;
        const animate = () => {
            timer -= 0.02;
            cyl.scale.x -= 0.05;
            cyl.scale.z -= 0.05;
            cyl.material.opacity = timer / 0.2;
            if (timer > 0) {
                requestAnimationFrame(animate);
            } else {
                scene.remove(cyl);
                geo.dispose();
                mat.dispose();
            }
        };
        animate();
    }

    _spawnHealVisual(pos, scene) {
        if (!scene) return;
        const geo = new THREE.RingGeometry(0.3, 0.7, 8);
        const mat = new THREE.MeshBasicMaterial({ color: '#10b981', side: THREE.DoubleSide });
        const ring = new THREE.Mesh(geo, mat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(pos.x, 0.15, pos.z);
        scene.add(ring);

        let timer = 0.35;
        const animate = () => {
            timer -= 0.025;
            ring.scale.addScalar(0.06);
            ring.material.opacity = timer / 0.35;
            if (timer > 0) {
                requestAnimationFrame(animate);
            } else {
                scene.remove(ring);
                geo.dispose();
                mat.dispose();
            }
        };
        animate();
    }



    reset() {
        this.spells.D.timer = 0;
        this.spells.F.timer = 0;
    }
}
