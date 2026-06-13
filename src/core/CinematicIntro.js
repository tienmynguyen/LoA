import * as THREE from 'three';
import { HeroFactory } from './HeroFactory.js';
import { MinionManager } from '../entities/MinionManager.js';

export class CinematicIntro {
    constructor(config = {}) {
        this.scene = config.scene;
        this.world = config.world;
        this.entityManager = config.entityManager;
        this.projectileSystem = config.projectileSystem;
        this.pathfinder = config.pathfinder;
        this.navZoneId = config.navZoneId;

        // Callbacks to main.js creation functions
        this.createTowerEntity = config.createTowerEntity;
        this.createNexusBase = config.createNexusBase;
        this.spawnBossDragon = config.spawnBossDragon;
        this.createEntityPhysics = config.createEntityPhysics;
        this.registerHpBar = config.registerHpBar;
        this.onSkip = config.onSkip;

        this.simulationHeroes = [];
        this.minionManager = null;
        this.active = false;

        // Cinematic camera state
        this.shotTimer = 0;
        this.shotIndex = 0;
        this.totalDuration = 0;

        // UI Element Reference
        this.overlayEl = null;

        // Checkpoints for lane pushing
        this.blueCheckpoints = [
            new THREE.Vector3(0, 0, 20),
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 0, -20),
            new THREE.Vector3(0, 0, -35)
        ];
        this.redCheckpoints = [
            new THREE.Vector3(0, 0, -20),
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 0, 20),
            new THREE.Vector3(0, 0, 35)
        ];
    }

    start() {
        this.active = true;
        window.cinematicIntroActive = true;

        console.log("🎬 Starting Cinematic Intro Simulation...");

        // 1. Hide Character Select overlay instantly
        const charSelect = document.getElementById('charSelectOverlay');
        if (charSelect) {
            charSelect.style.display = 'none';
            charSelect.style.opacity = '0';
        }

        // 2. Clear any lingering entities
        if (typeof window.clearGameEntities === 'function') {
            window.clearGameEntities();
        }

        // 3. Build UI Overlay (gorgeous cinematic look)
        this._buildUI();

        // 4. Spawn Intro Entities (3v3 Heroes, Towers, Nexus, Dragon)
        this._spawnSimulationWorld();

        // 5. Start Minion waves
        this.minionManager = new MinionManager({
            scene: this.scene,
            world: this.world,
            entityManager: this.entityManager,
            pathfinder: this.pathfinder,
            navZoneId: this.navZoneId,
            waveInterval: 12, // faster waves for intro combat
            firstWaveDelay: 1,
            minionPerWave: 3
        });
        this.minionManager.start();

        // Bind global skip keyboard listener
        this._keyboardHandler = (e) => {
            // Skip on key press of Space, Escape, or Enter only
            if (!e.repeat && (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter')) {
                this.stop();
            }
        };
        window.addEventListener('keydown', this._keyboardHandler);
    }

    stop() {
        if (!this.active) return;
        this.active = false;
        window.cinematicIntroActive = false;

        console.log("🎬 Stopping Cinematic Intro, transferring to Character Select Lobby...");

        // Remove keyboard handler
        window.removeEventListener('keydown', this._keyboardHandler);

        // Stop minion waves
        if (this.minionManager) {
            this.minionManager.stop();
            this.minionManager = null;
        }

        // Remove UI Overlay
        if (this.overlayEl && this.overlayEl.parentNode) {
            this.overlayEl.remove();
        }

        // Clear simulation entities
        if (typeof window.clearGameEntities === 'function') {
            window.clearGameEntities();
        }

        // Trigger onSkip callback to open lobby
        if (this.onSkip) {
            this.onSkip();
        }
    }

    update(dt) {
        if (!this.active) return;

        // 1. Update minion wave timer
        if (this.minionManager) {
            this.minionManager.update(dt);
        }

        // 2. Update AI logic and tick simulation heroes
        this.simulationHeroes.forEach(hero => {
            this._updateHeroAI(hero, dt);
            hero.update(dt);
        });

        // 3. Manage camera cuts
        this.totalDuration += dt;
        this.shotTimer += dt;
        if (this.shotTimer >= 4.0) {
            this.shotTimer = 0;
            this.shotIndex = (this.shotIndex + 1) % 5;
            console.log(`🎥 Cinematic Director cut: Shot ${this.shotIndex}`);
        }

        // Apply camera updates (skip if ultimate slow-motion cut is active)
        if (!window.ultimateCinematicActive) {
            this._applyCameraShot(dt);
        }
    }

    _spawnSimulationWorld() {
        const heroesConfig = HeroFactory.getHeroRosterData();

        // 3v3 Lineup
        const blueTeam = ['garen', 'goku', 'sontung'];
        const redTeam = ['ashe', 'yasuo', 'ronaldo'];

        // Spawn heroes at their respective Nexuses to march out to the lane
        const blueSpawns = [
            { x: -3.0, y: 0, z: 37.0 },
            { x:  0.0, y: 0, z: 36.0 },
            { x:  3.0, y: 0, z: 37.0 }
        ];
        const redSpawns = [
            { x: -3.0, y: 0, z: -37.0 },
            { x:  0.0, y: 0, z: -36.0 },
            { x:  3.0, y: 0, z: -37.0 }
        ];

        this.simulationHeroes = [];

        // Spawn Blue Team AI
        blueTeam.forEach((id, index) => {
            const pos = blueSpawns[index];
            const hc = heroesConfig[id];
            if (!hc) return;

            const phys = this.createEntityPhysics(hc.color, hc.radius, hc.height, pos, id);
            const hero = HeroFactory.createHero(id, `blue_sim_${id}`, hc.name, {
                team: 'BLUE',
                mesh: phys.mesh,
                body: phys.body,
                scene: this.scene,
                entityManager: this.entityManager,
                projectileSystem: this.projectileSystem
            });

            phys.mesh.traverse(child => { if (child.isMesh) child.userData.entityId = hero.id; });
            hero.isAI = true;
            hero.cinematicCpIdx = 0;

            // Instantly level up and learn all skills
            hero.state.level = 6;
            hero.state.currentHp = hero.state.maxHp;
            hero.state.currentMp = hero.state.maxMp;
            for (let i = 0; i < 5; i++) hero.grantSkillPoint();
            ['Q', 'W', 'E', 'R'].forEach(k => hero.upgradeSkill(k));

            this.entityManager.addEntity(hero);
            this.registerHpBar(hero, 'blue-team');
            this.simulationHeroes.push(hero);
        });

        // Spawn Red Team AI
        redTeam.forEach((id, index) => {
            const pos = redSpawns[index];
            const hc = heroesConfig[id];
            if (!hc) return;

            const phys = this.createEntityPhysics(hc.color, hc.radius, hc.height, pos, id);
            const hero = HeroFactory.createHero(id, `red_sim_${id}`, hc.name, {
                team: 'RED',
                mesh: phys.mesh,
                body: phys.body,
                scene: this.scene,
                entityManager: this.entityManager,
                projectileSystem: this.projectileSystem
            });

            phys.mesh.traverse(child => { if (child.isMesh) child.userData.entityId = hero.id; });
            hero.isAI = true;
            hero.cinematicCpIdx = 0;

            // Instantly level up and learn all skills
            hero.state.level = 6;
            hero.state.currentHp = hero.state.maxHp;
            hero.state.currentMp = hero.state.maxMp;
            for (let i = 0; i < 5; i++) hero.grantSkillPoint();
            ['Q', 'W', 'E', 'R'].forEach(k => hero.upgradeSkill(k));

            this.entityManager.addEntity(hero);
            this.registerHpBar(hero, 'red-team');
            this.simulationHeroes.push(hero);
        });

        // Spawn Towers, Nexuses, and Dragon
        this.createTowerEntity(0,  20, 'BLUE', 'Trụ Đồng Minh');
        this.createTowerEntity(0, -20, 'RED', 'Trụ Đối Thủ');

        this.createNexusBase(0, 39, 'BLUE', 'Blue Nexus');
        this.createNexusBase(0, -39, 'RED', 'Red Nexus');

        this.spawnBossDragon();
    }

    _updateHeroAI(hero, dt) {
        if (hero.isDead) return;

        // Auto heal and restore mana during intro to guarantee non-stop skill combos!
        if (hero.state) {
            hero.state.currentMp = hero.state.maxMp; // Always max mana
            const currentHp = hero.state.currentHp;
            const maxHp = hero.state.maxHp;
            if (currentHp < maxHp * 0.60) {
                hero.state.modifyHp(maxHp - currentHp);
            }
            // Clamp cooldown timers to max 3.0s for constant action
            for (const key of ['Q', 'W', 'E', 'R']) {
                const skill = hero.skills[key];
                if (skill && skill.cooldownTimer > 3.0) {
                    skill.cooldownTimer = 3.0;
                }
            }
        }

        const myPos = hero.body ? hero.body.position : hero.mesh.position;
        if (!myPos) return;

        const opponentTeam = hero.team === 'BLUE' ? 'RED' : 'BLUE';

        // 1. Scan for nearest enemy hero
        let closestEnemyHero = null;
        let closestEnemyHeroDist = Infinity;
        for (const ent of this.entityManager.getEntities()) {
            if (ent.isDead || ent.team !== opponentTeam || ent.entityType !== 'HERO') continue;
            const ep = ent.body ? ent.body.position : ent.mesh.position;
            if (!ep) continue;
            const dist = myPos.distanceTo(ep);
            if (dist < closestEnemyHeroDist) {
                closestEnemyHeroDist = dist;
                closestEnemyHero = ent;
            }
        }

        // Aggro & attack enemy hero
        if (closestEnemyHero && closestEnemyHeroDist <= 15.0) {
            hero.handleAttackCommand(closestEnemyHero);
            
            const targetPos = closestEnemyHero.body ? closestEnemyHero.body.position : closestEnemyHero.mesh.position;

            // Cast Ultimate (R) aggressively (normal cast without camera takeover)
            const rSkill = hero.skills.R;
            if (rSkill && rSkill.isLearned && rSkill.isLearned() && rSkill.isReady()) {
                if (hero.castR) hero.castR(targetPos);
            }

            // Cast normal skills aggressively
            for (const key of ['Q', 'W', 'E']) {
                const skill = hero.skills[key];
                if (skill && skill.isLearned && skill.isLearned() && skill.isReady()) {
                    if (key === 'Q') {
                        if (hero.castQ) hero.castQ(targetPos);
                        else if (skill.cast) skill.cast(targetPos);
                    } else if (key === 'W') {
                        if (hero.castW) hero.castW(targetPos);
                        else if (skill.cast) skill.cast(targetPos);
                    } else if (key === 'E') {
                        if (hero.castE) hero.castE(closestEnemyHero);
                        else if (skill.cast) skill.cast(closestEnemyHero);
                    }
                }
            }
            return;
        }

        // 2. Scan for nearest enemy minions or structures
        let closestTarget = null;
        let closestTargetDist = Infinity;
        for (const ent of this.entityManager.getEntities()) {
            if (ent.isDead || ent.team !== opponentTeam) continue;
            if (ent.entityType !== 'MINION' && ent.entityType !== 'TOWER' && ent.entityType !== 'NEXUS') continue;
            const ep = ent.body ? ent.body.position : ent.mesh.position;
            if (!ep) continue;
            const dist = myPos.distanceTo(ep);
            if (dist < closestTargetDist) {
                closestTargetDist = dist;
                closestTarget = ent;
            }
        }

        if (closestTarget && closestTargetDist <= 9.0) {
            hero.handleAttackCommand(closestTarget);
            return;
        }

        // 3. Move along lane checkpoints
        const checkpoints = hero.team === 'BLUE' ? this.blueCheckpoints : this.redCheckpoints;
        const targetCp = checkpoints[hero.cinematicCpIdx];
        const distToCp = myPos.distanceTo(targetCp);

        if (distToCp < 3.0) {
            if (hero.cinematicCpIdx < checkpoints.length - 1) {
                hero.cinematicCpIdx++;
            }
        }

        if (this.pathfinder && this.navZoneId) {
            try {
                const from = { x: myPos.x, y: 0, z: myPos.z };
                const to = { x: targetCp.x, y: 0, z: targetCp.z };
                const groupID = this.pathfinder.getGroup(this.navZoneId, from);
                const path = this.pathfinder.findPath(from, to, this.navZoneId, groupID);
                if (path && path.length > 0) {
                    hero.setPath(path);
                    return;
                }
            } catch (_) {}
        }
        hero.setPath([{ x: targetCp.x, y: 0, z: targetCp.z }]);
    }

    _applyCameraShot(dt) {
        const camera = window.camera;
        if (!camera) return;

        const timeInShot = this.shotTimer;

        switch (this.shotIndex) {
            case 0: {
                // MARCHING_OUT: High angle overview showing both teams running out from bases
                const prog = timeInShot / 4.0;
                const startPos = new THREE.Vector3(16, 18, 28);
                const endPos = new THREE.Vector3(12, 14, 18);
                const targetPos = new THREE.Vector3().lerpVectors(startPos, endPos, prog);

                camera.position.copy(targetPos);
                camera.lookAt(new THREE.Vector3(0, 1, 10));
                break;
            }
            case 1: {
                // LOW_ANGLE_MARCH: Side-view low tracking shot of heroes approaching each other
                const prog = timeInShot / 4.0;
                camera.position.set(-10, 4.5, 12 - prog * 10);
                camera.lookAt(new THREE.Vector3(0, 1.5, 4 - prog * 8));
                break;
            }
            case 2: {
                // INITIAL_CLASH: Low-angle orbital track focusing on the clashing heroes
                const activePair = this._findClosestOpponents();
                if (activePair) {
                    const midpoint = new THREE.Vector3().addVectors(activePair.aPos, activePair.bPos).multiplyScalar(0.5);
                    const angle = timeInShot * 0.70 + Math.PI / 4;
                    const desiredPos = midpoint.clone().add(new THREE.Vector3(Math.cos(angle) * 8.5, 4.5, Math.sin(angle) * 8.5));
                    camera.position.lerp(desiredPos, 0.15);
                    camera.lookAt(midpoint.clone().add(new THREE.Vector3(0, 1.0, 0)));
                } else {
                    camera.position.set(0, 12, 10);
                    camera.lookAt(new THREE.Vector3(0, 1, 0));
                }
                break;
            }
            case 3: {
                // COMBAT_FOCUS: High-action dramatic close-up of combat
                const activePair = this._findClosestOpponents();
                if (activePair) {
                    const midpoint = new THREE.Vector3().addVectors(activePair.aPos, activePair.bPos).multiplyScalar(0.5);
                    camera.position.set(midpoint.x - 7, midpoint.y + 3.8, midpoint.z + 5);
                    camera.lookAt(midpoint.clone().add(new THREE.Vector3(0, 1.0, 0)));
                } else {
                    camera.position.set(-8, 8, 8);
                    camera.lookAt(new THREE.Vector3(0, 1, 0));
                }
                break;
            }
            case 4: {
                // CONTINUOUS_BATTLE: Orbital tracking circling the main combat zone
                const activePair = this._findClosestOpponents();
                if (activePair) {
                    const midpoint = new THREE.Vector3().addVectors(activePair.aPos, activePair.bPos).multiplyScalar(0.5);
                    const angle = -timeInShot * 0.60;
                    const desiredPos = midpoint.clone().add(new THREE.Vector3(Math.cos(angle) * 9.5, 5.5, Math.sin(angle) * 9.5));
                    camera.position.lerp(desiredPos, 0.12);
                    camera.lookAt(midpoint.clone().add(new THREE.Vector3(0, 1.0, 0)));
                } else {
                    camera.position.set(0, 18, 12);
                    camera.lookAt(new THREE.Vector3(0, 1, 0));
                }
                break;
            }
        }
    }

    _findClosestOpponents() {
        let bestPair = null;
        let minDist = Infinity;

        const blueList = this.simulationHeroes.filter(h => !h.isDead && h.team === 'BLUE');
        const redList = this.simulationHeroes.filter(h => !h.isDead && h.team === 'RED');

        for (const b of blueList) {
            const bPos = b.body ? b.body.position : b.mesh.position;
            if (!bPos) continue;
            for (const r of redList) {
                const rPos = r.body ? r.body.position : r.mesh.position;
                if (!rPos) continue;

                const dist = bPos.distanceTo(rPos);
                if (dist < minDist) {
                    minDist = dist;
                    bestPair = { aPos: bPos.clone(), bPos: rPos.clone() };
                }
            }
        }
        return bestPair;
    }

    _buildUI() {
        // Create premium cinematic intro overlay HUD
        const container = document.createElement('div');
        container.id = 'cinematicIntroOverlay';
        container.style.cssText = `
            position: fixed;
            top: 0; left: 0; width: 100vw; height: 100vh;
            display: flex; flex-direction: column; justify-content: space-between;
            pointer-events: none; z-index: 9999;
            font-family: 'Outfit', 'Inter', sans-serif;
            color: #fff;
        `;

        // 1. Cinematic letterbox black bars
        const topBar = document.createElement('div');
        topBar.style.cssText = `
            width: 100%; height: 10vh;
            background: #000;
            box-shadow: 0 4px 20px rgba(0,0,0,0.85);
            display: flex; align-items: center; justify-content: center;
        `;
        topBar.innerHTML = `
            <div style="font-size: 1rem; font-weight: 800; letter-spacing: 5px; color: #fff; text-shadow: 0 0 10px rgba(255,255,255,0.3);">
                LEGENDS OF ANTIGRAVITY
            </div>
        `;

        const bottomBar = document.createElement('div');
        bottomBar.style.cssText = `
            width: 100%; height: 10vh;
            background: #000;
            box-shadow: 0 -4px 20px rgba(0,0,0,0.85);
            display: flex; align-items: center; justify-content: center;
        `;

        // 2. Spectator title and skip button
        const centerPanel = document.createElement('div');
        centerPanel.style.cssText = `
            flex-grow: 1;
            display: flex; flex-direction: column; justify-content: flex-end; align-items: center;
            padding-bottom: 2rem;
        `;

        const titleText = document.createElement('div');
        titleText.style.cssText = `
            font-size: 0.8rem; font-weight: 600; letter-spacing: 4px;
            color: var(--neon-blue); text-transform: uppercase;
            margin-bottom: 1rem;
            text-shadow: 0 0 8px rgba(0, 238, 255, 0.4);
            animation: pulseText 2s infinite alternate;
        `;
        titleText.textContent = `SPECTATOR MODE — AUTOMATED SIMULATION`;

        const skipBtn = document.createElement('button');
        skipBtn.style.cssText = `
            background: rgba(10, 15, 26, 0.7);
            border: 2px solid var(--neon-gold);
            color: #fff; font-family: 'Outfit', sans-serif;
            font-size: 0.95rem; font-weight: 800;
            letter-spacing: 2px; text-transform: uppercase;
            padding: 12px 36px; border-radius: 12px;
            cursor: pointer; pointer-events: auto;
            backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
            box-shadow: 0 0 15px rgba(255, 215, 0, 0.25), inset 0 0 5px rgba(255, 215, 0, 0.1);
            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        `;
        skipBtn.innerHTML = `⚔️ BẮT ĐẦU CHƠI (SKIP INTRO) ⚔️`;
        skipBtn.addEventListener('click', () => this.stop());
        skipBtn.addEventListener('mouseover', () => {
            skipBtn.style.transform = 'scale(1.05)';
            skipBtn.style.boxShadow = '0 0 25px rgba(255, 215, 0, 0.5)';
        });
        skipBtn.addEventListener('mouseout', () => {
            skipBtn.style.transform = 'scale(1)';
            skipBtn.style.boxShadow = '0 0 15px rgba(255, 215, 0, 0.25)';
        });

        // Add CSS keyframes for pulsing text
        const styles = document.createElement('style');
        styles.textContent = `
            @keyframes pulseText {
                from { opacity: 0.6; text-shadow: 0 0 5px rgba(0, 238, 255, 0.2); }
                to { opacity: 1; text-shadow: 0 0 12px rgba(0, 238, 255, 0.6); }
            }
        `;
        document.head.appendChild(styles);

        centerPanel.appendChild(titleText);
        centerPanel.appendChild(skipBtn);

        container.appendChild(topBar);
        container.appendChild(centerPanel);
        container.appendChild(bottomBar);

        document.body.appendChild(container);
        this.overlayEl = container;
    }
}
