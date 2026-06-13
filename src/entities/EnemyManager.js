import * as THREE from 'three';
import { HeroFactory } from '../core/HeroFactory.js';

export class EnemyManager {
    constructor(config = {}) {
        this.scene = config.scene;
        this.world = config.world;
        this.entityManager = config.entityManager;
        this.pathfinder = config.pathfinder;
        this.navZoneId = config.navZoneId;
        this.projectileSystem = config.projectileSystem;
        this.registerHpBar = config.registerHpBar;
        this.createEntityPhysics = config.createEntityPhysics;

        this.enemyHeroes = [];
        this.respawnQueue = []; // { heroId, timer }

        this.laneCheckpoints = [
            new THREE.Vector3(1, 0, -32),
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(-1, 0, 32)
        ];
    }

    spawnEnemyTeam(playerHeroId, secondHeroId) {
        // Find which heroes are not in the player's active duo
        const allHeroIds = ['garen', 'ashe', 'yasuo', 'goku', 'sontung', 'ronaldo'];
        const playerDuo = [playerHeroId, secondHeroId];
        const enemiesToSpawn = allHeroIds.filter(id => !playerDuo.includes(id));

        // In case there is only 1 left, let's also spawn Yasuo or Ashe to ensure we always have 2 enemies
        if (enemiesToSpawn.length < 2) {
            allHeroIds.forEach(id => {
                if (enemiesToSpawn.length < 2 && !enemiesToSpawn.includes(id)) {
                    enemiesToSpawn.push(id);
                }
            });
        }

        // Spawn locations
        const spawns = [
            { x: -3, y: 0, z: -34 },
            { x: 3, y: 0, z: -34 }
        ];

        enemiesToSpawn.slice(0, spawns.length).forEach((id, index) => {
            this.spawnEnemyHero(id, spawns[index]);
        });
    }

    spawnEnemyHero(heroId, position) {
        const heroesConfig = HeroFactory.getHeroRosterData();
        const hc = heroesConfig[heroId];
        const color = hc ? hc.color : '#60a5fa';
        const height = hc ? hc.height : 1.8;
        const radius = hc ? hc.radius : 0.5;

        const phys = this.createEntityPhysics(color, radius, height, position, heroId);

        const config = {
            team: 'RED',
            mesh: phys.mesh,
            body: phys.body,
            scene: this.scene,
            entityManager: this.entityManager,
            projectileSystem: this.projectileSystem
        };

        const displayName = `Enemy ${heroId.charAt(0).toUpperCase() + heroId.slice(1)}`;
        const hero = HeroFactory.createHero(heroId, `enemy_${heroId}`, displayName, config);

        phys.mesh.traverse(child => { if (child.isMesh) child.userData.entityId = hero.id; });
        
        // Custom flag to know it's an AI hero
        hero.isAI = true;
        hero.currentCheckpointIdx = 0;
        hero.aiSearchTimer = 0;

        // Custom death handler override for respawn
        const originalDie = hero.die.bind(hero);
        hero.die = (killer) => {
            originalDie(killer);

            // Hide mesh and remove physics body from the world
            if (hero.mesh) hero.mesh.visible = false;
            if (hero.body && this.world) {
                try { this.world.removeBody(hero.body); } catch(e) {}
            }

            // Calculate scaling respawn time based on game time
            const level = hero.state?.level ?? 1;
            const baseTime = 6 + (level - 1) * 2.5;
            const elapsedMinutes = (window.gameElapsedTime || 0) / 60;
            const timeMultiplier = 1.0 + elapsedMinutes * 0.15; // +15% per minute
            const finalTime = Math.min(baseTime * timeMultiplier, 60);

            this.respawnQueue.push({
                hero: hero,
                timer: finalTime,
                position: position
            });
            console.log(`💀 [AI Hero] ${hero.name} died. Respawn in ${finalTime.toFixed(1)} seconds (Game Time: ${elapsedMinutes.toFixed(1)}m)...`);
        };

        this.entityManager.addEntity(hero);
        this.registerHpBar(hero, 'red-team');
        this.enemyHeroes.push(hero);

        // Assign level-up hooks for AI enemy heroes
        const originalOnLevelUp = hero.state.onLevelUp;
        hero.state.onLevelUp = (newLevel) => {
            if (originalOnLevelUp) originalOnLevelUp(newLevel);
            hero.grantSkillPoint();
            hero.autoUpgradeSkill();
        };

        // Auto-grant 4 skill points and upgrade all skills for AI hero
        for (let i = 0; i < 4; i++) hero.grantSkillPoint();
        ['Q', 'W', 'E', 'R'].forEach(k => hero.upgradeSkill(k));
    }

    update(dt, playerHero) {
        // 1. Process Respawn Queue
        for (let i = this.respawnQueue.length - 1; i >= 0; i--) {
            const req = this.respawnQueue[i];
            req.timer -= dt;
            if (req.timer <= 0) {
                const hero = req.hero;

                // Restore HP/MP
                hero.state.currentHp = hero.state.maxHp;
                hero.state.currentMp = hero.state.maxMp;
                hero.isDead = false;

                // Teleport physics body
                if (hero.body) {
                    hero.body.position.set(req.position.x, 0.9, req.position.z);
                    hero.body.velocity.set(0, 0, 0);
                    hero.body.angularVelocity.set(0, 0, 0);
                    hero.body.wakeUp();
                    if (this.world) {
                        try { this.world.removeBody(hero.body); } catch(e) {}
                        this.world.addBody(hero.body);
                    }
                }

                // Sync mesh
                if (hero.mesh) {
                    hero.mesh.position.set(req.position.x, 0, req.position.z);
                    hero.mesh.visible = true;
                }

                // Resume FSM
                if (hero.stateMachine?.changeState) {
                    hero.stateMachine.changeState('IDLE');
                }

                hero.currentCheckpointIdx = 0; // reset checkpoint

                // Re-register HP bar
                this.registerHpBar(hero, 'red-team');

                console.log(`🔄 [AI Hero] ${hero.name} respawned!`);

                this.respawnQueue.splice(i, 1);
            }
        }

        // 2. Drive AI for active heroes
        this.enemyHeroes.forEach(hero => {
            if (hero.isDead) return; // Skip dead heroes
            hero.aiSearchTimer -= dt;
            if (hero.aiSearchTimer <= 0) {
                hero.aiSearchTimer = 0.25; // Search targets every 250ms
                this._evaluateAIBehavior(hero, playerHero);
            }
        });
    }

    _evaluateAIBehavior(hero, playerHero) {
        const myPos = hero.body ? hero.body.position : hero.mesh.position;
        if (!myPos) return;

        // 1. Scan for player hero (focus if nearby)
        const playerPos = playerHero.body ? playerHero.body.position : playerHero.mesh.position;
        const distToPlayer = playerPos ? this._flatDist(myPos, playerPos) : Infinity;

        let playerVisible = true;
        if (playerHero.isStealth) {
            const sameZone = hero.isStealth && hero.stealthZoneId === playerHero.stealthZoneId;
            if (distToPlayer > 2.5 && !sameZone) {
                playerVisible = false;
            }
        }

        if (playerPos && !playerHero.isDead && playerVisible && distToPlayer <= 11.0) {
            // Coordinate focus on player hero
            hero.handleAttackCommand(playerHero);
            
            // Skill Casting AI Logic
            if (distToPlayer <= hero.attackRange + 2.0) {
                this._castAISkills(hero, playerPos, playerHero);
            }
            return;
        }

        // 2. Scan for blue minions to attack / last-hit
        let bestMinionTarget = null;
        let closestMinionDist = Infinity;

        for (const entity of this.entityManager.entities.values()) {
            if (entity.isDead || entity.team !== 'BLUE' || entity.entityType !== 'MINION') {
                continue;
            }

            const mPos = entity.body ? entity.body.position : entity.mesh.position;
            if (!mPos) continue;

            const dist = this._flatDist(myPos, mPos);
            if (dist <= 10.0) {
                // Prioritize Last-hitting minions
                const canLastHit = entity.state.currentHp <= (hero.state.ad + 30);
                if (canLastHit) {
                    bestMinionTarget = entity;
                    break;
                }
                if (dist < closestMinionDist) {
                    closestMinionDist = dist;
                    bestMinionTarget = entity;
                }
            }
        }

        if (bestMinionTarget) {
            hero.handleAttackCommand(bestMinionTarget);
            return;
        }

        // 3. Lane Pushing (follow checkpoints to the player's base)
        const targetCp = this.laneCheckpoints[hero.currentCheckpointIdx];
        const distToCp = this._flatDist(myPos, targetCp);

        if (distToCp < 2.5) {
            // Proceed to next checkpoint
            if (hero.currentCheckpointIdx < this.laneCheckpoints.length - 1) {
                hero.currentCheckpointIdx++;
            }
        }

        this._aiNavigateTo(hero, targetCp);
    }

    _castAISkills(hero, targetPos, targetEntity) {
        if (hero.id.includes('garen')) {
            if (hero.skills.Q && hero.skills.Q.isReady()) {
                hero.skills.Q.cast();
            }
            if (hero.skills.W && hero.skills.W.isReady()) {
                hero.skills.W.cast();
            }
            if (hero.skills.E && hero.skills.E.isReady()) {
                hero.skills.E.cast(this.scene);
            }
        } else if (hero.id.includes('ashe')) {
            if (hero.skills.Q && hero.skills.Q.isReady()) {
                hero.skills.Q.cast();
            }
            if (hero.skills.W && hero.skills.W.isReady()) {
                hero.skills.W.cast(targetPos, this.projectileSystem);
            }
            if (hero.skills.R && hero.skills.R.isReady()) {
                hero.skills.R.cast(targetPos, this.projectileSystem);
            }
        } else if (hero.id.includes('yasuo')) {
            if (hero.skills.Q && hero.skills.Q.isReady()) {
                hero.castQ(targetPos);
            }
            if (hero.skills.W && hero.skills.W.isReady()) {
                hero.skills.W.cast();
            }
            if (hero.skills.E && hero.skills.E.isReady()) {
                hero.castE(targetEntity);
            }
        } else if (hero.id.includes('goku')) {
            if (hero.skills.Q && hero.skills.Q.isReady()) {
                hero.castQ(targetPos);
            }
            if (hero.skills.W && hero.skills.W.isReady()) {
                hero.castW(targetPos);
            }
            if (hero.skills.E && hero.skills.E.isReady()) {
                hero.castE();
            }
            if (hero.skills.R && hero.skills.R.isReady()) {
                hero.castR(targetPos);
            }
        } else if (hero.id.includes('sontung')) {
            if (hero.skills.Q && hero.skills.Q.isReady()) {
                hero.castQ(targetPos);
            }
            if (hero.skills.W && hero.skills.W.isReady()) {
                hero.castW();
            }
            if (hero.skills.E && hero.skills.E.isReady()) {
                hero.castE(targetPos);
            }
            if (hero.skills.R && hero.skills.R.isReady()) {
                hero.castR(targetPos);
            }
        } else if (hero.id.includes('ronaldo')) {
            if (hero.skills.Q && hero.skills.Q.isReady()) {
                hero.castQ(targetPos);
            }
            if (hero.skills.W && hero.skills.W.isReady()) {
                hero.castW();
            }
            if (hero.skills.E && hero.skills.E.isReady()) {
                hero.castE(targetPos);
            }
            if (hero.skills.R && hero.skills.R.isReady()) {
                hero.castR(targetPos);
            }
        }
    }

    _aiNavigateTo(hero, dest) {
        const myPos = hero.body ? hero.body.position : hero.mesh.position;
        if (!myPos) return;

        if (this.pathfinder && this.navZoneId) {
            try {
                const from = { x: myPos.x, y: 0, z: myPos.z };
                const to = { x: dest.x, y: 0, z: dest.z };
                const groupID = this.pathfinder.getGroup(this.navZoneId, from);
                const path = this.pathfinder.findPath(from, to, this.navZoneId, groupID);
                if (path && path.length > 0) {
                    hero.setPath(path);
                    return;
                }
            } catch (_) {}
        }
        hero.setPath([{ x: dest.x, y: 0, z: dest.z }]);
    }

    _flatDist(a, b) {
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        return Math.sqrt(dx * dx + dz * dz);
    }

    clear() {
        // Clear all spawned AI meshes and physics bodies via EntityManager (single source of truth)
        this.enemyHeroes.forEach(hero => {
            this.entityManager.removeEntity(hero.id);
            const bar = document.getElementById(`hp-bar-${hero.id}`);
            if (bar) bar.remove();
        });
        this.enemyHeroes = [];
        this.respawnQueue = [];
    }
}
