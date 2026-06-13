import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { EntityManager } from './src/entities/EntityManager.js';
import { HeroFactory } from './src/core/HeroFactory.js';
import { Minion } from './src/entities/Minion.js';
import { EntityBuilder } from './src/core/EntityBuilder.js';
import { InstancedVFXManager } from './src/core/InstancedVFXManager.js';
import { MapGenerator } from './src/core/MapGenerator.js';
import { Monster } from './src/entities/Monster.js';
import { MinionManager } from './src/entities/MinionManager.js';
import { JungleCampManager } from './src/entities/JungleCampManager.js';
import { InputController } from './src/core/InputController.js';
import { CameraFollow } from './src/core/CameraFollow.js';
import { ProjectileSystem } from './src/core/ProjectileSystem.js';
import { Pathfinding } from 'three-pathfinding';
import { BALANCING_CONFIG } from './src/core/balancingConfig.js';
import { Structure } from './src/entities/Structure.js';
import { Nexus } from './src/entities/Nexus.js';
import { Boss } from './src/entities/Boss.js';
import { EnemyManager } from './src/entities/EnemyManager.js';
import { SpellManager } from './src/core/SpellManager.js';
import { NebulaVFXManager } from './src/core/NebulaVFXManager.js';
import { SoundGenerator } from './src/core/SoundGenerator.js';
import { disposeHierarchy } from './src/core/utils.js';
import { CinematicIntro } from './src/core/CinematicIntro.js';

// ==========================================
// 1. Initial WebGL Scene & Camera Bootstrap
// ==========================================
const canvas = document.getElementById('gameCanvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#100e2b');
scene.fog = new THREE.FogExp2('#100e2b', 0.01);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 18, 12);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

// ==========================================
// 1b. Mini-map Camera & Renderer
// ==========================================
const minimapCamera = new THREE.OrthographicCamera(-32, 32, 32, -32, 1, 1000);
minimapCamera.position.set(0, 50, 0);
minimapCamera.lookAt(0, 0, 0);

const minimapCanvas = document.getElementById('minimapCanvas');
const minimapRenderer = new THREE.WebGLRenderer({ canvas: minimapCanvas, antialias: false });
minimapRenderer.setSize(180, 180);
minimapRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
minimapRenderer.toneMapping = THREE.ACESFilmicToneMapping;
minimapRenderer.toneMappingExposure = 1.15;



// MOBA camera — fixed angle, edge-pan, Space-lock (see CameraFollow.js)

// ==========================================
// 1c. Procedural Textures
// ==========================================
function createConcreteTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    
    // Deep obsidian space blue-black base
    ctx.fillStyle = '#0a0d16';
    ctx.fillRect(0, 0, 512, 512);
    
    // Add fine concrete noise and diagonal carbon weave pattern
    const imgData = ctx.getImageData(0, 0, 512, 512);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
        const x = (i / 4) % 512;
        const y = Math.floor((i / 4) / 512);
        
        let noise = (Math.random() - 0.5) * 8;
        // Subtle diagonal carbon-weave structure
        if ((x + y) % 4 === 0) noise += 3;
        if ((x - y) % 4 === 0) noise -= 3;
        
        // Large scale organic variations (clouds)
        const wave = Math.sin(x * 0.04) * Math.cos(y * 0.04) * 4;
        
        data[i] = Math.max(0, Math.min(255, data[i] + noise + wave + 2));      // R
        data[i+1] = Math.max(0, Math.min(255, data[i+1] + noise + wave + 5));  // G (slightly greener)
        data[i+2] = Math.max(0, Math.min(255, data[i+2] + noise + wave + 10)); // B (slightly bluer)
    }
    ctx.putImageData(imgData, 0, 0);
    
    // Draw subtle modular plate borders (bevel shadows and highlights)
    // Dark bottom-right border
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(512, 512);
    ctx.lineTo(512, 0);
    ctx.stroke();

    // Light top-left reflection highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 0);
    ctx.lineTo(512, 0);
    ctx.stroke();
    
    // Inner plate bevel border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    ctx.strokeRect(3, 3, 506, 506);
    
    // Draw cyan-blue glowing corner brackets inside the modular plates
    ctx.strokeStyle = 'rgba(0, 238, 255, 0.35)'; // Neon blue-cyan glow
    ctx.lineWidth = 1.8;
    const pad = 20; // padding from border
    const len = 12; // length of brackets
    
    // Top-Left corner bracket
    ctx.beginPath();
    ctx.moveTo(pad + len, pad);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad, pad + len);
    ctx.stroke();
    
    // Top-Right corner bracket
    ctx.beginPath();
    ctx.moveTo(512 - pad - len, pad);
    ctx.lineTo(512 - pad, pad);
    ctx.lineTo(512 - pad, pad + len);
    ctx.stroke();
    
    // Bottom-Left corner bracket
    ctx.beginPath();
    ctx.moveTo(pad + len, 512 - pad);
    ctx.lineTo(pad, 512 - pad);
    ctx.lineTo(pad, 512 - pad - len);
    ctx.stroke();
    
    // Bottom-Right corner bracket
    ctx.beginPath();
    ctx.moveTo(512 - pad - len, 512 - pad);
    ctx.lineTo(512 - pad, 512 - pad);
    ctx.lineTo(512 - pad, 512 - pad - len);
    ctx.stroke();
    
    // Draw an elegant glowing circular circuit node in the center
    ctx.strokeStyle = 'rgba(0, 238, 255, 0.2)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(256, 256, 12, 0, Math.PI * 2);
    ctx.stroke();
    
    // Center glowing core dot
    ctx.fillStyle = 'rgba(0, 238, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(256, 256, 3.5, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw subtle branch lines running from center node
    ctx.beginPath();
    // Branch top-left
    ctx.moveTo(256 - 8.5, 256 - 8.5);
    ctx.lineTo(216, 216);
    ctx.lineTo(160, 216);
    // Branch bottom-right
    ctx.moveTo(256 + 8.5, 256 + 8.5);
    ctx.lineTo(296, 296);
    ctx.lineTo(352, 296);
    // Branch top-right
    ctx.moveTo(256 + 8.5, 256 - 8.5);
    ctx.lineTo(296, 216);
    ctx.lineTo(296, 160);
    // Branch bottom-left
    ctx.moveTo(256 - 8.5, 256 + 8.5);
    ctx.lineTo(216, 296);
    ctx.lineTo(216, 352);
    ctx.stroke();
    
    // Tiny terminal dots on branches
    ctx.fillStyle = 'rgba(0, 238, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(160, 216, 2.5, 0, Math.PI * 2);
    ctx.arc(352, 296, 2.5, 0, Math.PI * 2);
    ctx.arc(296, 160, 2.5, 0, Math.PI * 2);
    ctx.arc(216, 352, 2.5, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw some subtle micro cyber-cracks/details
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.4)';
    ctx.lineWidth = 1.0;
    const crackCount = 3;
    for (let i = 0; i < crackCount; i++) {
        ctx.beginPath();
        let x = 60 + Math.random() * 392;
        let y = 60 + Math.random() * 392;
        ctx.moveTo(x, y);
        const segments = 2 + Math.floor(Math.random() * 2);
        for (let j = 0; j < segments; j++) {
            x += (Math.random() - 0.5) * 20;
            y += (Math.random() - 0.5) * 20;
            ctx.lineTo(x, y);
        }
        ctx.stroke();
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(12, 12); // repeats nicely over the 100x100 map
    return texture;
}

// Lighting
const ambientLight = new THREE.AmbientLight('#94a3b8', 1.0);
scene.add(ambientLight);

// Hemisphere Light simulating sky reflection (cyan-blue sky to warm grey ground)
const hemiLight = new THREE.HemisphereLight('#67e8f9', '#1e293b', 1.2);
hemiLight.position.set(0, 50, 0);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight('#ffffff', 1.8);
dirLight.position.set(15, 30, 10);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.bias = -0.0005;
dirLight.shadow.camera.left = -50;
dirLight.shadow.camera.right = 50;
dirLight.shadow.camera.top = 50;
dirLight.shadow.camera.bottom = -50;
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 150;
scene.add(dirLight);

// ==========================================
// 2. Cannon.js Physical Setup
// ==========================================
const world = new CANNON.World();
world.gravity.set(0, -9.82, 0);

// Physics ground
const groundMaterial = new CANNON.Material('ground');
const groundBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Plane(),
    material: groundMaterial
});
groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
world.addBody(groundBody);

// Visual ground plane (cement pavement style)
const groundGeo = new THREE.PlaneGeometry(100, 100);
const groundMat = new THREE.MeshStandardMaterial({
    map: createConcreteTexture(),
    roughness: 0.45,
    metalness: 0.6
});
const groundMesh = new THREE.Mesh(groundGeo, groundMat);
groundMesh.rotation.x = -Math.PI / 2;
groundMesh.receiveShadow = true;
scene.add(groundMesh);

// ==========================================
// 2b. Map Obstacles — Towers & Rock Walls
// ==========================================
function addObstacle(x, z, w, d, h = 3.5, color = '#334155') {
    // Visual box
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.3 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    // Physics wall
    const body = new CANNON.Body({
        mass: 0,
        shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)),
    });
    body.position.set(x, h / 2, z);
    world.addBody(body);
    return mesh;
}

// ── Procedural Map Generation ─────────────────────────────────────────
const cellSize = 3.0;
const MAP_LAYOUT = [
    [1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1], // row 0 (Z = -40.5)
    [1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1], // row 1
    [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1], // row 2
    [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1], // row 3
    [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1], // row 4
    [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1], // row 5 (extra base length)
    [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1], // row 6 (extra base length)
    
    // North jungle/cliffs area
    [1, 1, 1, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 2, 2, 0, 0, 1, 1, 1], // row 7 (jungle grass)
    [1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1], // row 8 (cliffs)
    [1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1], // row 9
    
    // Middle lane north sector
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], // row 10
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], // row 11
    
    // Middle river/grass sector (Combat area)
    [1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 1], // row 12
    [1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 1], // row 13
    [1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 1], // row 14
    [1, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 1], // row 15
    
    // Middle lane south sector
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], // row 16
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], // row 17
    
    // South jungle/cliffs area
    [1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1], // row 18 (cliffs)
    [1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1], // row 19
    [1, 1, 1, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 2, 2, 0, 0, 1, 1, 1], // row 20 (jungle grass)
    
    // South base (Blue team side) - 4 rows of widening base corridor
    [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1], // row 21 (extra base length)
    [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1], // row 22 (extra base length)
    [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1], // row 23
    [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1], // row 24
    [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1], // row 25
    [1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1], // row 26
    [1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1]  // row 27 (Z = 40.5)
];
MapGenerator.generateMap(scene, world, MAP_LAYOUT, cellSize);

// ==========================================
// 2c. NavMesh Setup (three-pathfinding)
// ==========================================
const pathfinding   = new Pathfinding();
const NAV_ZONE_ID   = 'level';

// Build a simple walkable geometry: large plane with rect holes for obstacles.
// For a production game, export a NavMesh from Blender. For the sandbox we
// procedurally construct a merged buffer geometry as an approximation.
(function buildNavMesh() {
    // We create two triangulated quads covering the two halves of the map
    // separated by the central obstacle, giving pathfinding a path around it.
    const verts = [];
    const indices = [];

    // Helper: add a rectangle patch of walkable floor
    function addPatch(x1, z1, x2, z2) {
        const base = verts.length / 3;
        verts.push(x1, 0, z1,  x2, 0, z1,  x2, 0, z2,  x1, 0, z2);
        indices.push(base, base+1, base+2,  base, base+2, base+3);
    }

    // Full map (-30 to +30 along X, -45 to +45 along Z) with a corridor through centre
    // Left half: x = -30 .. -0.5
    addPatch(-30, -45, -0.5, 45);
    // Centre corridor: x = -0.5 .. 0.5, z skips the centre obstacle area
    addPatch(-0.5, -45, 0.5, -3);
    addPatch(-0.5,   3, 0.5, 45);
    // Right half: x = 0.5 .. 30
    addPatch(0.5, -45, 30, 45);

    const navGeo = new THREE.BufferGeometry();
    navGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
    navGeo.setIndex(indices);
    navGeo.computeVertexNormals();

    const zone = Pathfinding.createZone(navGeo);
    pathfinding.setZoneData(NAV_ZONE_ID, zone);
    console.log('🗺️ [NavMesh] Zone created successfully.');
})();

// Projectile Manager Setup
const projectileSystem = new ProjectileSystem(scene);

// ==========================================
// 3. Spawning Characters and Entities
// ==========================================
const entityManager = new EntityManager(scene, world);
const vfxManager = new InstancedVFXManager(scene);
window.vfxManager = vfxManager;
const nebulaVFXManager = new NebulaVFXManager(scene);
window.nebulaVFXManager = nebulaVFXManager;

const soundGenerator = new SoundGenerator();
window.soundGenerator = soundGenerator;

const unlockAudio = () => {
    soundGenerator.resume();
    if (soundGenerator.ctx && soundGenerator.ctx.state === 'running') {
        window.removeEventListener('click', unlockAudio);
        window.removeEventListener('keydown', unlockAudio);
        window.removeEventListener('mousedown', unlockAudio);
    }
};
window.addEventListener('click', unlockAudio);
window.addEventListener('keydown', unlockAudio);
window.addEventListener('mousedown', unlockAudio);

const hpBarElements = new Map();

// Helper to construct meshes and bodies
// NOTE: Does NOT add to scene — EntityManager.addEntity() is the single source of truth
function createEntityPhysics(color, radius, height, startPos, heroKey = 'garen') {
    const group = EntityBuilder.createHero(heroKey, color, radius, height);

    // Cannon Physics
    const bodyMaterial = new CANNON.Material('character');
    const body = new CANNON.Body({
        mass: 60,
        shape: new CANNON.Cylinder(radius, radius, height, 16),
        material: bodyMaterial,
        linearDamping: 0.9,
        angularDamping: 1.0,
        fixedRotation: true
    });
    body.collisionFilterGroup = 4; // COLLISION_GROUP_HERO
    body.position.set(startPos.x, startPos.y + height/2, startPos.z);
    
    // Pre-sync mesh position so camera snap is accurate before first physics tick
    group.position.set(startPos.x, startPos.y, startPos.z);
    
    return { mesh: group, body };
}

// Generate DOM billboard HP Bar
function registerHpBar(entity, teamClass) {
    const container = document.getElementById('hpBarsContainer');
    
    const bar = document.createElement('div');
    bar.className = 'billboard-hp-bar';
    bar.id = `hp-bar-${entity.id}`;

    bar.innerHTML = `
        <div class="hp-label ${teamClass}">${entity.name} <span class="hp-label-text"></span></div>
        <div class="hp-progress-bg">
            <div class="hp-progress-fill ${teamClass}-fill" style="width: 100%;"></div>
        </div>
    `;

    container.appendChild(bar);

    // Cache the DOM queries on the element itself to avoid lookups in the render loop
    bar._fillElement = bar.querySelector('.hp-progress-fill');
    bar._textElement = bar.querySelector('.hp-label-text');

    hpBarElements.set(entity.id, bar);

    entity.onDeath = (slain, killer) => {
        // Announce
        if (slain.entityType === 'HERO') {
            if (!window.firstBloodTriggered) {
                window.firstBloodTriggered = true;
                if (window.playMobaAnnouncement) {
                    window.playMobaAnnouncement("⚔️ FIRST BLOOD! ⚔️", `${killer ? killer.name : 'An enemy'} drew first blood by slaying ${slain.name}!`, 'gold');
                }
            } else {
                if (window.playMobaAnnouncement) {
                    if (killer && killer.id === window.playerHero.id) {
                        window.playMobaAnnouncement("You have slain an enemy!", `Defeated ${slain.name}`, 'player');
                    } else if (slain.id === window.playerHero.id) {
                        window.playMobaAnnouncement("You have been slain!", `Killed by ${killer ? killer.name : 'an enemy'}`, 'enemy');
                    } else if (slain.team === 'BLUE') {
                        window.playMobaAnnouncement("An ally has been slain!", `${slain.name} fell in battle`, 'enemy');
                    } else if (slain.team === 'RED') {
                        window.playMobaAnnouncement("An enemy has been slain!", `${slain.name} fell in battle`, 'player');
                    }
                }
            }
        } else if (slain.entityType === 'TOWER') {
            // Handled inside Structure.js die() method!
        } else {
            announce(`${slain.name} has been slain!`);
        }

        bar.remove();
        hpBarElements.delete(slain.id);
    };
}

// Global dynamic references
let playerHero = null;
let activeRoster = [];
let HERO_ROSTER = {};
let focusIndex = 0;
let spellManager = null;
let enemyManager = null;
let minionManager = null;
let blueNexus = null;
let redNexus = null;
let bossDragon = null;
window.gameIsOver = true;

// ── Respawn system ──────────────────────────────────────────────
const respawnQueue = new Map(); // heroId -> { hero, timer, totalTime }

/** Compute respawn time for a hero based on level and game elapsed time */
function computeRespawnTime(hero) {
    const level = hero.state?.level ?? 1;
    const baseTime = 6 + (level - 1) * 2.5;
    const elapsedMinutes = (window.gameElapsedTime || 0) / 60;
    const timeMultiplier = 1.0 + elapsedMinutes * 0.15; // +15% per minute
    return Math.min(baseTime * timeMultiplier, 60); // Cap at 60 seconds
}

/** Teleport hero back to base and restore to full combat capacity */
function respawnHero(hero) {
    const spawnX = hero._spawnX ?? 0;
    const spawnZ = hero._spawnZ ?? 34;

    // Restore vitals
    hero.state.currentHp = hero.state.maxHp;
    hero.state.currentMp = hero.state.maxMp;
    hero.isDead = false;

    // Teleport physics body
    if (hero.body) {
        hero.body.position.set(spawnX, 0.9, spawnZ);
        hero.body.velocity.set(0, 0, 0);
        hero.body.angularVelocity.set(0, 0, 0);
        hero.body.wakeUp();
        if (world) {
            try { world.removeBody(hero.body); } catch(e) {}
            world.addBody(hero.body);
        }
    }
    // Sync mesh
    if (hero.mesh) {
        hero.mesh.position.set(spawnX, 0, spawnZ);
        hero.mesh.visible = true;
    }

    // Resume FSM
    if (hero.stateMachine?.changeState) {
        hero.stateMachine.changeState('IDLE');
    }

    // Re-register hp bar
    registerHpBar(hero, hero.team === 'BLUE' ? 'blue-team' : 'red-team');

    // Snap camera if this is the focused hero
    if (playerHero && hero.id === playerHero.id) {
        activeCameraFollow.snapToTarget();
    }

    if (window.playMobaAnnouncement) {
        window.playMobaAnnouncement(`${hero.name} đã hồi sinh!`, 'Quay trở lại chiến đấu!', 'player');
    }
}

/** Queue a hero for respawn and show countdown UI */
function scheduleRespawn(hero) {
    const totalTime = computeRespawnTime(hero);
    respawnQueue.set(hero.id, { hero, timer: totalTime, totalTime });

    // Show UI if this is the currently focused player hero
    if (playerHero && hero.id === playerHero.id) {
        const overlay = document.getElementById('respawnOverlay');
        const nameEl  = document.getElementById('respawnHeroName');
        const timerEl = document.getElementById('respawnTimerValue');
        if (overlay) {
            nameEl.textContent  = hero.name;
            timerEl.textContent = Math.ceil(totalTime);
            overlay.classList.add('active');
        }
    }
}

/** Called each frame to tick respawn timers and update UI */
function tickRespawnSystem(dt) {
    if (respawnQueue.size === 0) return;

    const overlay = document.getElementById('respawnOverlay');
    const timerEl = document.getElementById('respawnTimerValue');

    const toRespawn = [];

    // 1. Tick down all timers and identify heroes ready to respawn
    for (const [id, entry] of respawnQueue) {
        entry.timer -= dt;

        // Update overlay display for the focused hero
        if (playerHero && id === playerHero.id && overlay) {
            const secs = Math.ceil(Math.max(0, entry.timer));
            if (timerEl) timerEl.textContent = secs;
        }

        if (entry.timer <= 0) {
            toRespawn.push(entry);
        }
    }

    // 2. Safely perform deletions and respawns outside of the Map iterator to avoid skipping entries
    for (const entry of toRespawn) {
        const id = entry.hero.id;
        respawnQueue.delete(id);

        // Hide overlay if this was the focused hero
        if (playerHero && id === playerHero.id && overlay) {
            overlay.classList.remove('active');
        }

        respawnHero(entry.hero);
    }
}

function createTowerEntity(x, z, team, name) {
    const height = 5.0;
    const teamColor = team === 'BLUE' ? '#1e40af' : '#9b1c1c';
    const emissiveColor = team === 'BLUE' ? '#38bdf8' : '#f87171';

    // Materials
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8, metalness: 0.2 });
    const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.8, roughness: 0.2 });
    const teamMat = new THREE.MeshStandardMaterial({ color: teamColor, roughness: 0.6, metalness: 0.4 });
    const coreMat = new THREE.MeshStandardMaterial({
        color: emissiveColor,
        emissive: emissiveColor,
        emissiveIntensity: 1.5,
        roughness: 0.1,
        metalness: 0.1
    });

    const group = new THREE.Group();
    group.userData.height = height;

    // 1. Base pedestal (stone octagonal slab)
    const baseGeo = new THREE.CylinderGeometry(1.3, 1.5, 1.0, 8);
    const baseMesh = new THREE.Mesh(baseGeo, stoneMat);
    baseMesh.position.y = -height / 2 + 0.5; // Relative center Y
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    group.add(baseMesh);

    // Gold trim for base
    const baseTrim = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.15, 8), goldTrimMat);
    baseTrim.position.y = 0.45;
    baseMesh.add(baseTrim);

    // 2. Central glowing energy capsule
    const coreGeo = new THREE.CylinderGeometry(0.45, 0.45, 2.8, 8);
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = -height / 2 + 2.4;
    coreMesh.castShadow = true;
    group.add(coreMesh);

    // 3. Four outer stone support pillars surrounding the core
    const pillarGeo = new THREE.CylinderGeometry(0.15, 0.15, 2.8, 8);
    const angles = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
    const dist = 0.8;
    for (const angle of angles) {
        const pillar = new THREE.Mesh(pillarGeo, stoneMat);
        pillar.position.set(Math.cos(angle) * dist, -height / 2 + 2.4, Math.sin(angle) * dist);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        
        // Add gold bands around pillars
        const bandGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.1, 8);
        const band1 = new THREE.Mesh(bandGeo, goldTrimMat);
        band1.position.y = 0.8;
        const band2 = new THREE.Mesh(bandGeo, goldTrimMat);
        band2.position.y = -0.8;
        pillar.add(band1, band2);

        group.add(pillar);
    }

    // 4. Top platform (Capital)
    const topPlatformGeo = new THREE.CylinderGeometry(1.2, 0.9, 0.7, 8);
    const topPlatform = new THREE.Mesh(topPlatformGeo, stoneMat);
    topPlatform.position.y = -height / 2 + 4.15;
    topPlatform.castShadow = true;
    topPlatform.receiveShadow = true;
    group.add(topPlatform);

    // Team color shield/banner on the front and back of the top platform
    const bannerGeo = new THREE.BoxGeometry(0.5, 0.8, 0.05);
    const bannerFront = new THREE.Mesh(bannerGeo, teamMat);
    bannerFront.position.set(0, -0.2, 1.22);
    topPlatform.add(bannerFront);

    const bannerBack = bannerFront.clone();
    bannerBack.position.set(0, -0.2, -1.22);
    topPlatform.add(bannerBack);

    // 5. Floating double-pyramid crystal at top
    const crystalGeo = new THREE.OctahedronGeometry(0.52, 0);
    const crystalMesh = new THREE.Mesh(crystalGeo, coreMat);
    crystalMesh.name = 'tower_crystal';
    crystalMesh.position.y = height / 2 + 0.45; // Starts at top
    crystalMesh.castShadow = true;
    group.add(crystalMesh);

    // Positioning the visual group initially
    group.position.set(x, height / 2, z);

    // 2. Physics static body — Cylinder shape for smooth minion navigation
    const body = new CANNON.Body({
        mass: 0,
        shape: new CANNON.Cylinder(1.4, 1.4, height, 16),
    });
    body.collisionFilterGroup = 16; // COLLISION_GROUP_STRUCTURE
    body.collisionFilterMask = ~8;  // Collides with everything EXCEPT COLLISION_GROUP_MINION (8)
    body.position.set(x, height / 2, z);

    // 3. Structure class instance
    const tower = new Structure(`tower_${team.toLowerCase()}`, name, {
        team,
        mesh: group,
        body,
        attackRange: 11.5,
        attackCooldown: 1.5,
        projectileSystem,
        entityManager,
        entityRadius: 1.4,
        statsConfig: {
            level: 1,
            baseHp: 6000,
            baseHpRegen: 0,
            baseMp: 0,
            baseAd: 120,
            baseArmor: 45,
            baseMr: 45,
            growthHp: 0,
            growthMp: 0,
            growthAd: 0,
            growthArmor: 0,
            growthMr: 0
        }
    });

    group.traverse(child => { if (child.isMesh) child.userData.entityId = tower.id; });
    entityManager.addEntity(tower);
    registerHpBar(tower, team === 'BLUE' ? 'blue-team' : 'red-team');
    return tower;
}

function setupLevelUpHooks() {
    for (const key in HERO_ROSTER) {
        const hero = HERO_ROSTER[key].entity;
        const originalOnLevelUp = hero.state.onLevelUp;
        hero.state.onLevelUp = (newLevel) => {
            if (originalOnLevelUp) originalOnLevelUp(newLevel);
            announce(`🌟 ${hero.name} LEVELED UP to Level ${newLevel}!`);
            if (window.spawnLevelUpParticles) window.spawnLevelUpParticles(hero);
            if (window.playerHero && hero.id === window.playerHero.id) {
                if (window.playMobaAnnouncement) {
                    window.playMobaAnnouncement('Level Up!', `Reached Level ${newLevel}`, 'gold');
                }
            }
            // Grant a skill point on level up
            hero.grantSkillPoint();
            // AI heroes auto-upgrade their skill
            if (window.playerHero && hero.id !== window.playerHero.id) {
                hero.autoUpgradeSkill();
            }
        };
    }
}

function clearGameEntities() {
    window.clearGameEntities = clearGameEntities;
    // Clear static labels
    if (window.staticLabels) {
        for (const label of window.staticLabels) {
            if (label.element && label.element.parentNode) {
                label.element.remove();
            }
        }
        window.staticLabels = [];
    }

    // Remove all DOM hp-bars for active entities
    for (const entity of entityManager.entities.values()) {
        const bar = document.getElementById(`hp-bar-${entity.id}`);
        if (bar) bar.remove();
    }

    // Clear enemy manager (clears enemyHeroes, their bodies/meshes, and hp bars)
    if (enemyManager) {
        enemyManager.clear();
        enemyManager = null;
    }

    // Clear minion manager
    if (minionManager) {
        minionManager.stop();
        minionManager = null;
    }

    // Clean up all entities in the manager (handles physics world, scene, and team sets)
    entityManager.clearAll();
    
    // Clear active projectiles in ProjectileSystem
    if (projectileSystem) {
        projectileSystem.clear();
    }

    // Clear active damage texts
    for (const text of activeDamageTexts) {
        if (text.element && text.element.parentNode) {
            text.element.remove();
        }
    }
    activeDamageTexts.length = 0;

    // Clear active level-up particles/VFX
    for (const vfx of activeVFX) {
        if (vfx.destroy) vfx.destroy();
    }
    activeVFX.length = 0;

    // Clear particle systems to prevent leaks
    if (window.nebulaVFXManager) {
        window.nebulaVFXManager.clear();
    }
    if (window.vfxManager) {
        window.vfxManager.clear();
    }

    // Reset active wind walls
    window.windWalls = [];
    
    hpBarElements.clear();
    const hpBarsContainer = document.getElementById('hpBarsContainer');
    if (hpBarsContainer) hpBarsContainer.innerHTML = '';

    bossDragon = null;
    blueNexus = null;
    redNexus = null;

    window.firstBloodTriggered = false;
    window.minionsSpawnedAnnounced = false;
}

function initGame(primaryHeroId, secondaryHeroId) {
    console.log(`🎮 Initializing game: Slot1=${primaryHeroId}, Slot2=${secondaryHeroId}`);
    
    window.gameElapsedTime = 0;
    
    // Initial render of minimap background to prevent empty canvas at start
    setTimeout(() => {
        minimapRenderer.render(scene, minimapCamera);
    }, 50);
    minimapRenderCounter = 0;

    // Clear all existing dynamic entities
    clearGameEntities();
    respawnQueue.clear();
    const respawnOverlay = document.getElementById('respawnOverlay');
    if (respawnOverlay) respawnOverlay.classList.remove('active');

    // Reset jungle camps
    if (jungleCampManager && jungleCampManager._camps) {
        for (const camp of jungleCampManager._camps) {
            for (const m of camp.monsters) {
                entityManager.removeEntity(m.id); // Removes mesh from scene and body from world
                const bar = document.getElementById(`hp-bar-${m.id}`);
                if (bar) bar.remove();
            }
            camp.monsters = [];
            camp.respawning = false;
            camp.respawnTimer = 0;
            // Respawn monsters
            jungleCampManager._respawnCamp(camp);
        }
    }

    // Hero spawn positions (primary and secondary blue team)
    const SPAWN_POSITIONS = [
        { x: -2, y: 0, z: 34 },
        { x:  2, y: 0, z: 34 }
    ];

    const heroesConfig = HeroFactory.getHeroRosterData();
    HERO_ROSTER = {};

    [primaryHeroId, secondaryHeroId].forEach((heroId, index) => {
        if (!heroId) return;
        const sp = SPAWN_POSITIONS[index];
        const hc = heroesConfig[heroId];
        if (!hc) return;

        const phys = createEntityPhysics(hc.color, hc.radius, hc.height, sp, heroId);
        
        const config = {
            team: 'BLUE',
            mesh: phys.mesh,
            body: phys.body,
            scene,
            entityManager,
            projectileSystem
        };

        const heroInstance = HeroFactory.createHero(heroId, heroId, hc.name, config);
        heroInstance._spawnX = sp.x;
        heroInstance._spawnZ = sp.z;

        phys.mesh.traverse(child => { if (child.isMesh) child.userData.entityId = heroInstance.id; });
        entityManager.addEntity(heroInstance);
        registerHpBar(heroInstance, 'blue-team');

        const origDie = heroInstance.die.bind(heroInstance);
        heroInstance.die = (killer) => {
            origDie(killer);
            if (heroInstance.mesh) heroInstance.mesh.visible = false;
            if (heroInstance.body && world) {
                try { world.removeBody(heroInstance.body); } catch(e) {}
            }
            scheduleRespawn(heroInstance);
        };

        window[heroId + "Hero"] = heroInstance;

        const skillsMapped = {};
        for (const [key, skillData] of Object.entries(hc.skills)) {
            skillsMapped[key] = skillData.name;
        }

        HERO_ROSTER[heroId] = {
            entity: heroInstance,
            portrait: hc.name[0],
            label: hc.name,
            skills: {
                Q: skillsMapped.Q || '-',
                W: skillsMapped.W || '-',
                E: skillsMapped.E || '-',
                R: skillsMapped.R || '-'
            }
        };
    });

    activeRoster = [primaryHeroId, secondaryHeroId];
    focusIndex = 0;

    // Snap camera to player hero immediately
    applyFocus(true);

    // Spawn Enemy AI Team (pass both player hero IDs to shape the opposing team)
    enemyManager = new EnemyManager({
        scene, world, entityManager,
        pathfinder: pathfinding, navZoneId: NAV_ZONE_ID,
        projectileSystem, registerHpBar, createEntityPhysics
    });
    enemyManager.spawnEnemyTeam(primaryHeroId, secondaryHeroId);

    // Spawn Defense Towers
    createTowerEntity(0,  20, 'BLUE', 'Trụ Đồng Minh');
    createTowerEntity(0, -20, 'RED', 'Trụ Đối Thủ');

    // Spawn Nexuses
    blueNexus = createNexusBase(0, 39, 'BLUE', 'Blue Nexus');
    redNexus = createNexusBase(0, -39, 'RED', 'Red Nexus');

    // Spawn Neutral Dragon Boss
    spawnBossDragon();

    // Initialize Spell Manager
    spellManager = new SpellManager({
        pathfinder: pathfinding, navZoneId: NAV_ZONE_ID, entityManager, scene
    });

    // Initialize Minion Manager
    minionManager = new MinionManager({
        scene,
        world,
        entityManager,
        pathfinder: pathfinding,
        navZoneId: NAV_ZONE_ID,
        onSpawnMinion: (minion, team) => {
            registerHpBar(minion, team === 'BLUE' ? 'blue-team' : 'red-team');
        }
    });
    minionManager.start();
    window.minionManager = minionManager;

    setupLevelUpHooks();

    window.gameIsOver = false;
    announce("⚔️ TRẬN ĐẤU BẮT ĐẦU! ⚔️");
}

function spawnBossDragon() {
    const radius = 1.8;
    const height = 3.0;

    // Visual: A large orange sphere group representing a voxel dragon
    const group = EntityBuilder.createBoss();

    // Physics — Do NOT call world.addBody() here; EntityManager.addEntity() does it
    const body = new CANNON.Body({
        mass: 300,
        shape: new CANNON.Cylinder(radius, radius, height, 16),
        linearDamping: 0.9,
        angularDamping: 1.0,
        fixedRotation: true
    });
    body.collisionFilterGroup = 32; // COLLISION_GROUP_MONSTER
    const spawnPos = { x: 18, y: 0, z: 0 };
    body.position.set(spawnPos.x, spawnPos.y + height / 2, spawnPos.z);
    group.position.set(spawnPos.x, spawnPos.y, spawnPos.z); // Pre-sync mesh position

    bossDragon = new Boss('dragon_boss', 'Elder Dragon', {
        spawnPosition: spawnPos,
        mesh: group,
        body: body,
        scene: scene,
        entityManager: entityManager,
        maxHp: 5000,
        ad: 180,
        attackSpeed: 0.65,
        attackRange: 5.0,
        leashRange: 12.0,
        aggroRange: 7.0,
        goldReward: 250,
        xpReward: 300
    });

    bossDragon.pathfinder = pathfinding;
    bossDragon.navZoneId = NAV_ZONE_ID;

    group.traverse(child => { if (child.isMesh) child.userData.entityId = bossDragon.id; });
    entityManager.addEntity(bossDragon);
    registerHpBar(bossDragon, 'red-team');
}

function createNexusBase(x, z, team, name) {
    const w = 4.0, d = 4.0, h = 6.0;
    const teamColor = team === 'BLUE' ? '#1d4ed8' : '#b91c1c';
    const emissiveColor = team === 'BLUE' ? '#38bdf8' : '#f87171';

    // Visual Group
    const group = new THREE.Group();

    // Materials
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8, metalness: 0.2 });
    const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.8, roughness: 0.2 });
    const teamMat = new THREE.MeshStandardMaterial({ color: teamColor, roughness: 0.6, metalness: 0.4 });
    const coreMat = new THREE.MeshStandardMaterial({
        color: emissiveColor,
        emissive: emissiveColor,
        emissiveIntensity: 1.6,
        roughness: 0.1,
        metalness: 0.1
    });

    // 1. Tiered stone steps base
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.8, 4.0), stoneMat);
    step1.position.y = 0.4;
    step1.castShadow = true;
    step1.receiveShadow = true;
    group.add(step1);

    const step2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, 3.2), stoneMat);
    step2.position.y = 0.8 + 0.3;
    step2.castShadow = true;
    step2.receiveShadow = true;
    group.add(step2);

    const step3 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 2.4), stoneMat);
    step3.position.y = 1.4 + 0.2;
    step3.castShadow = true;
    step3.receiveShadow = true;
    group.add(step3);

    // Gold trim borders around step 3
    const trimBorder = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.15, 2.5), goldTrimMat);
    trimBorder.position.y = 1.8 + 0.075;
    group.add(trimBorder);

    // 2. Corner pillars/arches
    const pillarPositions = [
        { x: -1.3, z: -1.3 },
        { x: 1.3, z: -1.3 },
        { x: -1.3, z: 1.3 },
        { x: 1.3, z: 1.3 }
    ];

    for (const pos of pillarPositions) {
        const pillarGroup = new THREE.Group();
        pillarGroup.position.set(pos.x, 2.0, pos.z);

        // Lower straight pillar
        const pillarGeo = new THREE.BoxGeometry(0.4, 1.8, 0.4);
        const pillar = new THREE.Mesh(pillarGeo, stoneMat);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        pillarGroup.add(pillar);

        // Slanted upper arch piece pointing towards center
        const archPiece = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.2, 0.35), goldTrimMat);
        archPiece.position.set(-pos.x * 0.3, 1.2, -pos.z * 0.3);
        // Rotate arch piece to lean inward
        archPiece.lookAt(0, 3.2, 0);
        archPiece.castShadow = true;
        pillarGroup.add(archPiece);

        // Add small team banner hanging from pillar
        const bannerGeo = new THREE.BoxGeometry(0.3, 0.7, 0.04);
        const banner = new THREE.Mesh(bannerGeo, teamMat);
        banner.position.y = -0.3;
        banner.position.z = pos.z < 0 ? -0.22 : 0.22;
        pillar.add(banner);

        group.add(pillarGroup);
    }

    // 3. Floating, rotating Nexus core crystal
    const crystalGeo = new THREE.OctahedronGeometry(0.9, 0);
    const nexusCore = new THREE.Mesh(crystalGeo, coreMat);
    nexusCore.name = 'nexus_core';
    nexusCore.position.set(0, 3.2, 0);
    nexusCore.castShadow = true;
    group.add(nexusCore);

    // Positioning the visual group initially
    group.position.set(x, 0, z);

    // Physics static body
    const body = new CANNON.Body({
        mass: 0,
        shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)),
    });
    body.collisionFilterGroup = 16; // COLLISION_GROUP_STRUCTURE
    body.collisionFilterMask = ~8;  // Collides with everything EXCEPT COLLISION_GROUP_MINION (8)
    body.position.set(x, h / 2, z);

    const waypoints = team === 'BLUE' ? [
        new THREE.Vector3(-1, 0, 20),
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(1, 0, -20),
        new THREE.Vector3(0, 0, -37)
    ] : [
        new THREE.Vector3(1, 0, -20),
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-1, 0, 20),
        new THREE.Vector3(0, 0, 37)
    ];

    const nexus = new Nexus(`nexus_${team.toLowerCase()}`, name, {
        team,
        mesh: group,
        body,
        attackRange: 0,
        projectileSystem,
        entityManager,
        pathfinder: pathfinding,
        navZoneId: NAV_ZONE_ID,
        laneWaypoints: waypoints,
        spawnInterval: 30,
        firstSpawnDelay: 5,
        minionCount: 3,
        spawnOffset: new THREE.Vector3(0, 0, team === 'BLUE' ? -4 : 4),
        onSpawnMinion: (minion, mTeam, teamCls) => {
            registerHpBar(minion, teamCls);
            const now = performance.now();
            const lastAnnounceKey = `lastMinionAnnounce_${mTeam}`;
            if (!window[lastAnnounceKey] || now - window[lastAnnounceKey] > 1000) {
                window[lastAnnounceKey] = now;
                if (!window.minionsSpawnedAnnounced) {
                    window.minionsSpawnedAnnounced = true;
                    if (window.playMobaAnnouncement) {
                        window.playMobaAnnouncement("⚔️ Lính đã xuất kích! ⚔️", "Trận chiến bắt đầu!", "gold");
                    }
                } else {
                    announce(`${mTeam === 'BLUE' ? '🔵' : '🔴'} Đợt lính phe ${mTeam} xuất kích!`);
                }
            }
        },
        onNexusDestroyed: (destroyedTeam) => {
            endGame(destroyedTeam === 'BLUE' ? 'DEFEAT' : 'VICTORY');
        },
        statsConfig: {
            level: 1,
            baseHp: 1000,
            baseHpRegen: 0,
            baseMp: 0,
            baseAd: 0,
            baseArmor: 50,
            baseMr: 50,
            growthHp: 0,
            growthMp: 0,
            growthAd: 0,
            growthArmor: 0,
            growthMr: 0
        }
    });

    group.traverse(child => { if (child.isMesh) child.userData.entityId = nexus.id; });
    entityManager.addEntity(nexus);
    registerHpBar(nexus, team === 'BLUE' ? 'blue-team' : 'red-team');
    return nexus;
}

function endGame(status) {
    const overlay = document.getElementById('gameEndOverlay');
    const title = document.getElementById('gameEndTitle');
    const sub = document.getElementById('gameEndSub');
    const kda = document.getElementById('gameEndKda');
    const gold = document.getElementById('gameEndGold');

    if (overlay) {
        overlay.style.display = 'flex';
        setTimeout(() => overlay.style.opacity = '1', 50);

        if (status === 'VICTORY') {
            title.className = 'victory-title';
            title.textContent = 'VICTORY';
            sub.textContent = 'Nhà chính đối phương đã bị phá hủy!';
        } else {
            title.className = 'defeat-title';
            title.textContent = 'DEFEAT';
            sub.textContent = 'Nhà chính đồng minh đã bị phá hủy!';
        }

        if (kda) kda.textContent = `KDA: ${playerHero.kills} / ${playerHero.deaths} / ${playerHero.assists}`;
        if (gold) gold.textContent = `Vàng kiếm được: ${playerHero.state.gold}g`;
    }

    window.gameIsOver = true;
}

// ==========================================
// 3c. Jungle Camp Manager
// ==========================================
const jungleCampManager = new JungleCampManager({
    scene,
    world,
    entityManager,
    pathfinder:  pathfinding,
    navZoneId:   NAV_ZONE_ID,
    onSpawnMonster: (monster) => {
        registerHpBar(monster, 'red-team');
    },
});
jungleCampManager.build();

// ==========================================
// 4. Click Indicator Ring Effect
// ==========================================
let clickRing = null;
let clickRingTimer = 0;

function spawnClickIndicator(point, colorHex = 0x39ff14) {
    if (clickRing) {
        scene.remove(clickRing);
        disposeHierarchy(clickRing);
    }

    const ringGeom = new THREE.RingGeometry(0.1, 0.4, 32);
    const ringMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8
    });
    clickRing = new THREE.Mesh(ringGeom, ringMat);
    clickRing.rotation.x = -Math.PI / 2;
    clickRing.position.copy(point);
    clickRing.position.y = 0.05;
    scene.add(clickRing);
    
    clickRingTimer = 0.25;
}

function updateClickIndicator(dt) {
    if (!clickRing) return;
    clickRingTimer -= dt;
    
    clickRing.scale.addScalar(dt * 4.0);
    clickRing.material.opacity = clickRingTimer / 0.25;

    if (clickRingTimer <= 0) {
        scene.remove(clickRing);
        disposeHierarchy(clickRing);
        clickRing = null;
    }
}

// ==========================================
// 5. InputController Integration
// ==========================================
const activeCameraFollow = new CameraFollow(camera, playerHero, {
    offset:       new THREE.Vector3(0, 22, 15),
    renderer,
    edgeSize:     60,
    edgePanSpeed: 30,
    lerpFactor:   0.15,
});
activeCameraFollow.snapToTarget();
window.cameraFollow = activeCameraFollow;

function getTargetMeshes() {
    const meshes = [];
    for (const entity of entityManager.entities.values()) {
        // Only expose enemy/neutral entities as click targets.
        // Friendly (BLUE) heroes must NOT be in this list — clicking them
        // would trigger an attack command instead of a ground-move command.
        if (!entity.isDead && entity.mesh && entity.team !== 'BLUE') {
            meshes.push(entity.mesh);
        }
    }
    return meshes;
}

const inputController = new InputController(camera, renderer.domElement, groundMesh, getTargetMeshes);

inputController.onGroundRightClick = (hitPoint) => {
    if (!playerHero) return;
    spawnClickIndicator(hitPoint, 0x00eeff);
    playerHero.handleMoveCommand(hitPoint);
};

inputController.onTargetRightClick = (entityId) => {
    if (!playerHero) return;
    const target = entityManager.getEntity(entityId);
    if (!target) return;

    // Safety guard: never attack a teammate — fall through to move instead
    if (target.team === playerHero.team) {
        playerHero.handleMoveCommand(target.mesh.position);
        return;
    }

    spawnClickIndicator(target.mesh.position, 0xff3131);
    playerHero.handleAttackCommand(target);
};

// ==========================================
// 6. UI HUD Sync & Projections
// ==========================================
const tempV = new THREE.Vector3();

function updateHpBarsBillboard() {
    for (const entity of entityManager.entities.values()) {
        const bar = hpBarElements.get(entity.id);
        if (!bar) continue;

        if (entity.isDead) {
            bar.classList.remove('visible');
            continue;
        }

        tempV.copy(entity.mesh.position);
        tempV.y += (entity.id === 'ashe' ? 1.35 : 1.45); // Height offsets

        tempV.project(camera);

        if (tempV.z > 1) {
            bar.classList.remove('visible');
            continue;
        }

        const x = (tempV.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-tempV.y * 0.5 + 0.5) * window.innerHeight;

        bar.style.left = `${x}px`;
        bar.style.top = `${y}px`;
        bar.classList.add('visible');

        const fill = bar._fillElement;
        const pct = Math.max(0, (entity.state.currentHp / entity.state.maxHp) * 100);
        if (fill) fill.style.width = `${pct}%`;

        const txt = bar._textElement;
        if (txt) txt.textContent = `[${Math.floor(entity.state.currentHp)}/${entity.state.maxHp}]`;
    }
}

let activeHudCallbacks = null;

function removeHudListeners(hero) {
    if (!hero || !activeHudCallbacks) return;
    
    hero.events.off('hpChanged', activeHudCallbacks.onHpChanged);
    hero.events.off('mpChanged', activeHudCallbacks.onMpChanged);
    hero.events.off('xpChanged', activeHudCallbacks.onXpChanged);
    hero.events.off('goldChanged', activeHudCallbacks.onGoldChanged);
    hero.events.off('levelChanged', activeHudCallbacks.onLevelChanged);
    hero.events.off('inventoryChanged', activeHudCallbacks.onInventoryChanged);
    hero.events.off('skillCooldown', activeHudCallbacks.onSkillCooldown);
    hero.events.off('summonerCooldown', activeHudCallbacks.onSummonerCooldown);
    if (activeHudCallbacks.onSkillPointGranted) hero.events.off('skillPointGranted', activeHudCallbacks.onSkillPointGranted);
    if (activeHudCallbacks.onSkillUpgraded)     hero.events.off('skillUpgraded', activeHudCallbacks.onSkillUpgraded);

    activeHudCallbacks = null;
}

function initHudListeners(hero) {
    if (!hero) return;

    activeHudCallbacks = {
        onHpChanged: ({ current, max }) => {
            const hpPct = Math.max(0, (current / max) * 100);
            const fill = document.getElementById('hudHpFill');
            if (fill) fill.style.width = `${hpPct}%`;
            const text = document.getElementById('hudHpText');
            if (text) text.textContent = `${Math.floor(current)} / ${max}`;
        },
        onMpChanged: ({ current, max }) => {
            const mpPct = Math.max(0, (current / max) * 100);
            const fill = document.getElementById('hudMpFill');
            if (fill) fill.style.width = `${mpPct}%`;
            const text = document.getElementById('hudMpText');
            if (text) text.textContent = `${Math.floor(current)} / ${max}`;
        },
        onGoldChanged: (gold) => {
            const goldEl = document.getElementById('heroGold');
            if (goldEl) goldEl.textContent = gold;
            updateShopPricesAndButtons(hero);
        },
        onLevelChanged: (level) => {
            const levelEl = document.getElementById('heroLevel');
            if (levelEl) levelEl.textContent = level;
        },
        onInventoryChanged: () => {
            updateInventoryHud(hero);
            updateShopPricesAndButtons(hero);
        },
        onSkillCooldown: ({ key, timer }) => {
            const cdOverlay = document.getElementById(`cd${key}`);
            if (cdOverlay) {
                if (timer > 0) {
                    cdOverlay.textContent = timer.toFixed(1);
                    cdOverlay.classList.add('active');
                } else {
                    cdOverlay.classList.remove('active');
                }
            }
        },
        onSummonerCooldown: ({ key, timer }) => {
            const cdOverlay = document.getElementById(`cdSpell${key}`);
            if (cdOverlay) {
                if (timer > 0) {
                    cdOverlay.textContent = timer.toFixed(1);
                    cdOverlay.classList.add('active');
                } else {
                    cdOverlay.classList.remove('active');
                }
            }
        },
        onXpChanged: ({ xp, level }) => {
            const reqXp = hero.state.xpTable[level];
            const xpPct = reqXp ? Math.min(100, Math.max(0, (xp / reqXp) * 100)) : 100;
            const fill = document.getElementById('hudXpFill');
            if (fill) fill.style.width = `${xpPct}%`;
            const text = document.getElementById('hudXpText');
            if (text) text.textContent = reqXp ? `${xp} / ${reqXp} XP` : 'MAX';
        }
    };

    hero.events.on('hpChanged', activeHudCallbacks.onHpChanged);
    hero.events.on('mpChanged', activeHudCallbacks.onMpChanged);
    hero.events.on('xpChanged', activeHudCallbacks.onXpChanged);
    hero.events.on('goldChanged', activeHudCallbacks.onGoldChanged);
    hero.events.on('levelChanged', activeHudCallbacks.onLevelChanged);
    hero.events.on('inventoryChanged', activeHudCallbacks.onInventoryChanged);
    hero.events.on('skillCooldown', activeHudCallbacks.onSkillCooldown);
    hero.events.on('summonerCooldown', activeHudCallbacks.onSummonerCooldown);
    // Skill progression events
    activeHudCallbacks.onSkillPointGranted = () => updateSkillUpgradeHud(hero);
    activeHudCallbacks.onSkillUpgraded = () => updateSkillUpgradeHud(hero);
    hero.events.on('skillPointGranted', activeHudCallbacks.onSkillPointGranted);
    hero.events.on('skillUpgraded', activeHudCallbacks.onSkillUpgraded);
    updateSkillUpgradeHud(hero);
}

function updateInventoryHud(hero) {
    if (!hero || !hero.state || !hero.state.inventory) return;
    const slots = hero.state.inventory.slots;
    for (let i = 0; i < 6; i++) {
        const item = slots[i];
        const slotEl = document.querySelector(`.inventory-slot[data-slot="${i}"]`);
        if (slotEl) {
            const nameEl = slotEl.querySelector('.inventory-name');
            nameEl.textContent = item ? item.name : '-';
            
            let indicator = slotEl.querySelector('.inventory-active-indicator');
            if (item && item.active) {
                if (!indicator) {
                    indicator = document.createElement('div');
                    indicator.className = 'inventory-active-indicator';
                    slotEl.appendChild(indicator);
                }
            } else {
                if (indicator) indicator.remove();
            }
        }
    }
}

/**
 * Refresh the skill upgrade HUD: + buttons, lock overlays, pip indicators.
 */
function updateSkillUpgradeHud(hero) {
    if (!hero || !hero.skills) return;

    const hasPoints = hero.skillPoints > 0;
    const heroLvl   = hero.state ? hero.state.level : 1;

    ['Q', 'W', 'E', 'R'].forEach(key => {
        const skill   = hero.skills[key];
        const btnEl   = document.getElementById(`upg${key}`);
        const lockEl  = document.getElementById(`lock${key}`);
        const pipsEl  = document.getElementById(`pips${key}`);
        if (!skill) return;

        // Upgrade button visibility
        if (btnEl) {
            let canShow = hasPoints && skill.canUpgrade();
            // R ultimate: only show button if hero meets level requirement
            if (key === 'R' && canShow) {
                const allowedUltLvls = [6, 11, 16];
                const reqLvl = allowedUltLvls[skill.level] || 999;
                if (heroLvl < reqLvl) canShow = false;
            }
            btnEl.classList.toggle('visible', canShow);

            // Wire up click once (guard with dataset flag)
            if (!btnEl.dataset.wired) {
                btnEl.dataset.wired = '1';
                btnEl.addEventListener('click', () => {
                    if (window.playerHero) {
                        window.playerHero.upgradeSkill(key);
                        // updateSkillUpgradeHud is called via event
                    }
                });
            }
        }

        // Lock overlay
        if (lockEl) {
            lockEl.classList.toggle('hidden', skill.isLearned());
        }

        // Pip indicators
        if (pipsEl) {
            pipsEl.innerHTML = '';
            for (let i = 0; i < skill.maxLevel; i++) {
                const pip = document.createElement('div');
                pip.className = 'skill-pip' + (i < skill.level ? ' filled' : '');
                pipsEl.appendChild(pip);
            }
        }
    });
}

function updateShopPricesAndButtons(hero) {
    if (!hero || !hero.state || !hero.state.inventory) return;
    const buyButtons = document.querySelectorAll('.buy-btn');
    buyButtons.forEach(btn => {
        const itemId = btn.dataset.id;
        const item = shopItems.find(i => i.id === itemId);
        if (item) {
            const check = hero.state.inventory.checkRecipe(item);
            const itemPrice = item.price !== undefined ? item.price : item.cost;
            const finalPrice = Math.max(0, itemPrice - check.discount);

            const card = btn.closest('.item-card');
            if (card) {
                const priceEl = card.querySelector('.item-price');
                if (priceEl) {
                    if (check.discount > 0) {
                        priceEl.innerHTML = `<span style="text-decoration: line-through; opacity: 0.5; font-size: 10px; margin-right: 4px;">${itemPrice}g</span>${finalPrice}g`;
                    } else {
                        priceEl.textContent = `${itemPrice}g`;
                    }
                }
            }

            btn.disabled = !hero.state.inventory.canBuy(item);
        }
    });
}

function syncHud(hero) {
    if (!hero) return;

    const portraitEl = document.getElementById('heroPortraitText');
    if (portraitEl) portraitEl.textContent = hero.name[0];

    const nameEl = document.getElementById('heroName');
    if (nameEl) nameEl.textContent = hero.name;

    const levelEl = document.getElementById('heroLevel');
    if (levelEl) levelEl.textContent = hero.state.level;

    const goldEl = document.getElementById('heroGold');
    if (goldEl) goldEl.textContent = hero.state.gold;

    const kdaEl = document.getElementById('heroKda');
    if (kdaEl) {
        kdaEl.textContent = `${hero.kills}/${hero.deaths}/${hero.assists}`;
    }

    const hpPct = Math.max(0, (hero.state.currentHp / hero.state.maxHp) * 100);
    const hudHpFill = document.getElementById('hudHpFill');
    if (hudHpFill) hudHpFill.style.width = `${hpPct}%`;
    const hudHpText = document.getElementById('hudHpText');
    if (hudHpText) hudHpText.textContent = `${Math.floor(hero.state.currentHp)} / ${hero.state.maxHp}`;

    const mpPct = Math.max(0, (hero.state.currentMp / hero.state.maxMp) * 100);
    const hudMpFill = document.getElementById('hudMpFill');
    if (hudMpFill) hudMpFill.style.width = `${mpPct}%`;
    const hudMpText = document.getElementById('hudMpText');
    if (hudMpText) hudMpText.textContent = `${Math.floor(hero.state.currentMp)} / ${hero.state.maxMp}`;

    const reqXp = hero.state.xpTable[hero.state.level];
    const xpPct = reqXp ? Math.min(100, Math.max(0, (hero.state.xp / reqXp) * 100)) : 100;
    const hudXpFill = document.getElementById('hudXpFill');
    if (hudXpFill) hudXpFill.style.width = `${xpPct}%`;
    const hudXpText = document.getElementById('hudXpText');
    if (hudXpText) hudXpText.textContent = reqXp ? `${hero.state.xp} / ${reqXp} XP` : 'MAX';

    const skills = ['Q', 'W', 'E', 'R'];
    skills.forEach(key => {
        const skill = hero.skills[key];
        const cdOverlay = document.getElementById(`cd${key}`);
        if (cdOverlay) {
            if (skill && skill.timer > 0) {
                cdOverlay.textContent = skill.timer.toFixed(1);
                cdOverlay.classList.add('active');
            } else {
                cdOverlay.classList.remove('active');
            }
        }
    });

    if (spellManager) {
        ['D', 'F'].forEach(key => {
            const spell = spellManager.spells[key];
            const cdOverlay = document.getElementById(`cdSpell${key}`);
            if (cdOverlay) {
                if (spell && spell.timer > 0) {
                    cdOverlay.textContent = spell.timer.toFixed(1);
                    cdOverlay.classList.add('active');
                } else {
                    cdOverlay.classList.remove('active');
                }
            }
        });
    }

    updateInventoryHud(hero);
    updateShopPricesAndButtons(hero);
    updateSkillUpgradeHud(hero);
}

function announce(message) {
    const parent = document.getElementById('topAnnouncements');
    const div = document.createElement('div');
    div.className = 'announcement';
    div.textContent = message;
    parent.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}

// ==========================================
// 7. Dual-Hero Roster & Tab Switching
// ==========================================

function focusedHeroId()   { return activeRoster[focusIndex]; }
function focusedHeroData() { return HERO_ROSTER[focusedHeroId()]; }

/** Apply HUD + camera to focused hero WITHOUT disturbing the other hero's FSM. */
function applyFocus(snap = true) {
    const data = focusedHeroData();
    if (!data) return;

    // Unsubscribe from previous hero events to avoid memory leaks and incorrect updates
    if (window.playerHero) {
        removeHudListeners(window.playerHero);
    }

    playerHero = data.entity;
    window.playerHero = playerHero;

    document.getElementById('heroPortraitText').textContent = data.portrait;
    document.getElementById('heroName').textContent         = data.label;
    document.getElementById('nameQ').textContent = data.skills.Q;
    document.getElementById('nameW').textContent = data.skills.W;
    document.getElementById('nameE').textContent = data.skills.E;
    document.getElementById('nameR').textContent = data.skills.R;

    // Highlight all active roster buttons, bold-border the focused one
    document.querySelectorAll('.hero-switch-btn').forEach(btn => {
        const inRoster  = activeRoster.includes(btn.dataset.hero);
        const isFocused = btn.dataset.hero === focusedHeroId();
        btn.classList.toggle('active',  isFocused);
        btn.classList.toggle('in-roster', inRoster && !isFocused);
    });

    activeCameraFollow.setTarget(playerHero);
    if (snap) activeCameraFollow.snapToTarget();

    // Bind to the new hero's events and sync the HUD instantly
    initHudListeners(playerHero);
    syncHud(playerHero);

    // Sync respawn overlay: show if focused hero is dead and queued for respawn
    const respawnEl = document.getElementById('respawnOverlay');
    const nameEl    = document.getElementById('respawnHeroName');
    const timerEl   = document.getElementById('respawnTimerValue');
    if (respawnEl) {
        const entry = respawnQueue.get(playerHero.id);
        if (entry) {
            nameEl.textContent  = playerHero.name;
            timerEl.textContent = Math.ceil(Math.max(0, entry.timer));
            respawnEl.classList.add('active');
        } else {
            respawnEl.classList.remove('active');
        }
    }
}

/** Tab key: switch focus to the other hero in the duo (FSM states preserved on both). */
function tabFocus() {
    if (activeRoster.length < 2) return;
    focusIndex = (focusIndex + 1) % activeRoster.length;
    applyFocus(false);
    announce(`⇄ Now controlling: ${focusedHeroData().label}`);
}

/** Click a hero button: puts that hero into slot[focusIndex] of the active duo. */
function switchHero(heroId) {
    if (!HERO_ROSTER[heroId]) return;
    activeRoster[focusIndex] = heroId;
    applyFocus(false);
    announce(`✔ ${focusedHeroData().label} in slot ${focusIndex + 1}`);
}

// Expose entities globally
window.playerHero = playerHero;
window.entityManager = entityManager;

document.getElementById('heroSwitcher').addEventListener('click', (e) => {
    if (e.target.classList.contains('hero-switch-btn')) {
        switchHero(e.target.dataset.hero);
    }
});

function setupCharSelect() {
    // ── Dual-hero slot selection state ─────────────────────────────
    const slots = { 1: null, 2: null }; // heroId for each slot
    const HERO_NAMES = { garen: 'Garen', ashe: 'Ashe', yasuo: 'Yasuo', goku: 'Goku', sontung: 'Sơn Tùng M-TP', ronaldo: 'Ronaldo' };

    function refreshSlotUI() {
        // Update slot indicator panels
        const ind1 = document.getElementById('slotIndicator1');
        const ind2 = document.getElementById('slotIndicator2');
        const nm1  = document.getElementById('slotName1');
        const nm2  = document.getElementById('slotName2');
        const startBtn = document.getElementById('charSelectStart');

        nm1.textContent = slots[1] ? HERO_NAMES[slots[1]] : 'Chưa chọn';
        nm2.textContent = slots[2] ? HERO_NAMES[slots[2]] : 'Chưa chọn';
        ind1.className = 'slot-indicator' + (slots[1] ? ' filled' : '');
        ind2.className = 'slot-indicator' + (slots[2] ? ' filled-2' : '');

        // Enable start button only when both slots are filled
        if (slots[1] && slots[2]) {
            startBtn.classList.add('ready');
        } else {
            startBtn.classList.remove('ready');
        }

        // Update card & button visual states
        document.querySelectorAll('.hero-card-select').forEach(card => {
            const hid = card.dataset.hero;
            card.classList.toggle('selected-1', slots[1] === hid);
            card.classList.toggle('selected-2', slots[2] === hid);

            card.querySelectorAll('.select-btn').forEach(btn => {
                const slotNum = parseInt(btn.dataset.slot);
                btn.classList.toggle('selected-slot1', slotNum === 1 && slots[1] === hid);
                btn.classList.toggle('selected-slot2', slotNum === 2 && slots[2] === hid);
            });
        });
    }

    // Slot button click handlers
    document.querySelectorAll('.hero-card-select .select-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const slotNum = parseInt(btn.dataset.slot);
            const heroId  = btn.dataset.hero;

            // If this hero is already in the OTHER slot, swap it out
            const otherSlot = slotNum === 1 ? 2 : 1;
            if (slots[otherSlot] === heroId) return; // cannot pick same hero in both slots

            slots[slotNum] = heroId;
            refreshSlotUI();
        });
    });

    // Start button
    document.getElementById('charSelectStart').addEventListener('click', () => {
        if (!slots[1] || !slots[2]) return;
        const overlay = document.getElementById('charSelectOverlay');
        overlay.style.opacity = '0';
        setTimeout(() => overlay.style.display = 'none', 500);
        initGame(slots[1], slots[2]);

        // Auto-play procedural BGM on start if enabled
        const musicBtn = document.getElementById('musicToggleBtn');
        if (musicBtn && musicBtn.classList.contains('active') && window.soundGenerator) {
            window.soundGenerator.startBGM();
        }
    });

    // Music toggle button controller
    const musicBtn = document.getElementById('musicToggleBtn');
    if (musicBtn) {
        musicBtn.addEventListener('click', () => {
            if (musicBtn.classList.contains('active')) {
                musicBtn.classList.remove('active');
                musicBtn.textContent = '🔇 OFF';
                if (window.soundGenerator) {
                    window.soundGenerator.stopBGM();
                }
            } else {
                musicBtn.classList.add('active');
                musicBtn.textContent = '🎵 ON';
                if (window.soundGenerator) {
                    window.soundGenerator.startBGM();
                }
            }
        });
    }

    // Restart flow: show selection screen again and reset slots
    document.getElementById('restartGameBtn').addEventListener('click', () => {
        const endOverlay = document.getElementById('gameEndOverlay');
        if (endOverlay) {
            endOverlay.style.opacity = '0';
            setTimeout(() => endOverlay.style.display = 'none', 500);
        }
        slots[1] = null;
        slots[2] = null;
        refreshSlotUI();
        const selectOverlay = document.getElementById('charSelectOverlay');
        selectOverlay.style.display = 'flex';
        setTimeout(() => selectOverlay.style.opacity = '1', 50);
    });

    refreshSlotUI(); // set initial state
}
setupCharSelect();

// ==========================================
// 8. QWER Smart Casting keyboard hotkeys
// ==========================================
window.addEventListener('keydown', (e) => {
    if (window.ultimateCinematicActive) return;
    if (['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyD', 'KeyF', 'Tab', 'KeyA', 'KeyO', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].includes(e.code)) {
        e.preventDefault();
    }

    // [DEBUG] O — Grant enough XP to level up player hero by 10 levels
    if (e.code === 'KeyO') {
        if (playerHero && !playerHero.isDead) {
            const state = playerHero.state;
            const targetLevel = Math.min(18, state.level + 10);
            let levelsGained = 0;
            while (state.level < targetLevel) {
                const needed = state.xpTable[state.level];
                if (!needed) break;
                state.addExperience(needed - state.xp + 1); // force level-up
                levelsGained++;
            }
            // Auto-allocate pending skill points — break if no skill can be upgraded
            // (prevents infinite loop when all skills are maxed or R is level-gated)
            let safetyLimit = 100;
            while (playerHero.skillPoints > 0 && safetyLimit-- > 0) {
                const before = playerHero.skillPoints;
                playerHero.autoUpgradeSkill();
                if (playerHero.skillPoints === before) break; // nothing upgraded, exit
            }
            announce(`⬆️ [DEBUG] ${playerHero.name} +${levelsGained} levels → Lv ${state.level}!`);
            syncHud(playerHero);
        }
        return;
    }

    // Summoner Spells hotkeys
    if (e.code === 'KeyD') {
        const castPoint = inputController.cursorPoint;
        if (castPoint && spellManager && playerHero) {
            spellManager.castSpell('D', playerHero, castPoint);
        }
        return;
    }
    if (e.code === 'KeyF') {
        const castPoint = inputController.cursorPoint;
        if (castPoint && spellManager && playerHero) {
            spellManager.castSpell('F', playerHero, castPoint);
        }
        return;
    }

    // Use Active Items (Digit 1-6 keys)
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].includes(e.code)) {
        const slotIdx = parseInt(e.code.replace('Digit', '')) - 1;
        const item = playerHero.state.inventory.slots[slotIdx];
        if (item) {
            const name = item.name;
            const success = playerHero.state.useItem(slotIdx);
            if (success) {
                announce(`🔮 Activated ${name}!`);
            }
        } else {
            announce(`⚠️ Slot ${slotIdx + 1} is empty.`);
        }
        return;
    }

    // Tab — cycle focus to the other hero in the duo (no state interruption)
    if (e.code === 'Tab') {
        tabFocus();
        return;
    }


    if (!playerHero || playerHero.isDead) return;

    // A Key — Auto-attack the closest enemy or neutral inside attack range (closest to cursor)
    if (e.code === 'KeyA') {
        let closestTarget = null;
        let minCursorDistance = Infinity;

        const heroPos = playerHero.body ? playerHero.body.position : playerHero.mesh.position;
        const cursorPos = inputController.cursorPoint;

        for (const entity of entityManager.entities.values()) {
            if (entity.isDead || entity.team === playerHero.team || entity.id === playerHero.id) {
                continue;
            }

            const targetPos = entity.body ? entity.body.position : entity.mesh.position;
            
            // Check if within Hero's attack range
            const dxHero = targetPos.x - heroPos.x;
            const dzHero = targetPos.z - heroPos.z;
            const distFromHero = Math.sqrt(dxHero * dxHero + dzHero * dzHero);
            const attackThreshold = playerHero.attackRange + playerHero.entityRadius + (entity.entityRadius || 0.4);

            if (distFromHero <= attackThreshold) {
                // Measure distance to cursor
                const dxCursor = targetPos.x - cursorPos.x;
                const dzCursor = targetPos.z - cursorPos.z;
                const distFromCursor = Math.sqrt(dxCursor * dxCursor + dzCursor * dzCursor);

                if (distFromCursor < minCursorDistance) {
                    minCursorDistance = distFromCursor;
                    closestTarget = entity;
                }
            }
        }

        if (closestTarget) {
            spawnClickIndicator(closestTarget.mesh.position, 0xff3131);
            playerHero.handleAttackCommand(closestTarget);
            announce(`⚔️ Attacking ${closestTarget.name}!`);
        } else {
            announce(`⚠️ No enemy within attack range.`);
        }
        return;
    }

    console.log(`[Input] Key pressed: ${e.code} | Active Hero: ${playerHero.name} | Cursor position: (${inputController.cursorPoint.x.toFixed(2)}, ${inputController.cursorPoint.z.toFixed(2)})`);

    if (e.code === 'KeyQ') {
        if (playerHero.id === 'goku') {
            // Goku Q is a HOLD skill — startCastQ on keydown
            if (playerHero.startCastQ) {
                console.log(`[Input] Goku Q HOLD START`);
                window._gokuQCursorPos = inputController.cursorPoint.clone();
                playerHero.startCastQ(inputController.cursorPoint);
            }
        } else if (playerHero.castQ) {
            console.log(`[Input] Dispatch Q to ${playerHero.name}`);
            playerHero.castQ(inputController.cursorPoint);
        } else {
            console.log(`[Input] ${playerHero.name} has no Q skill.`);
        }
    }
    if (e.code === 'KeyW') {
        if (playerHero.castW) {
            console.log(`[Input] Dispatch W to ${playerHero.name}`);
            playerHero.castW(inputController.cursorPoint);
        } else {
            console.log(`[Input] ${playerHero.name} has no W skill.`);
        }
    }
    if (e.code === 'KeyE') {
        if (playerHero.id === 'yasuo') {
            // Yasuo targeted sweep (E)
            let target = null;
            if (inputController.cursorEntityId) {
                target = entityManager.getEntity(inputController.cursorEntityId);
            } else {
                // Find closest red creep target in 2.5 units of cursor point
                let minDist = 2.5;
                for (const ent of entityManager.entities.values()) {
                    if (ent.team === 'RED' && !ent.isDead) {
                        const entPos = ent.body ? ent.body.position : ent.mesh.position;
                        const dx = entPos.x - inputController.cursorPoint.x;
                        const dz = entPos.z - inputController.cursorPoint.z;
                        const dist = Math.sqrt(dx*dx + dz*dz);
                        if (dist < minDist) {
                            minDist = dist;
                            target = ent;
                        }
                    }
                }
            }
            console.log(`[Input] Dispatch Yasuo E onto target: ${target ? target.name : 'None'}`);
            playerHero.castE(target);
        } else if (playerHero.castE) {
            console.log(`[Input] Dispatch E to ${playerHero.name}`);
            playerHero.castE();
        } else {
            console.log(`[Input] ${playerHero.name} has no E skill.`);
        }
    }
    if (e.code === 'KeyR') {
        if (playerHero.castR) {
            console.log(`[Input] Dispatch R to ${playerHero.name}`);
            if (canTriggerR(playerHero, inputController.cursorPoint)) {
                triggerUltimateCinematic(playerHero, inputController.cursorPoint);
            } else {
                playerHero.castR(inputController.cursorPoint);
            }
        } else {
            console.log(`[Input] ${playerHero.name} has no R skill.`);
        }
    }
});

// Keyup — handle Q release for hold skills (Goku Kamehameha)
window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyQ') {
        if (playerHero && playerHero.id === 'goku' && playerHero.stopCastQ) {
            playerHero.stopCastQ();
        }
    }
});

// Track cursor position for Goku Q hold update
window.addEventListener('mousemove', () => {
    if (playerHero && playerHero.id === 'goku' && playerHero.skills && playerHero.skills.Q && playerHero.skills.Q.isCharging) {
        if (inputController && inputController.cursorPoint) {
            window._gokuQCursorPos = inputController.cursorPoint.clone();
        }
    }
});

// ==========================================
// 9. Shop System Setup
// ==========================================
// ==========================================
// 9. Shop System Setup & Visual Feedback (Damage Text)
// ==========================================
const shopItems = BALANCING_CONFIG.items;

const activeDamageTexts = [];
const damageTextContainer = document.createElement('div');
damageTextContainer.id = 'damageTextContainer';
damageTextContainer.style.position = 'absolute';
damageTextContainer.style.top = '0';
damageTextContainer.style.left = '0';
damageTextContainer.style.width = '100%';
damageTextContainer.style.height = '100%';
damageTextContainer.style.pointerEvents = 'none';
damageTextContainer.style.zIndex = '100';
document.getElementById('uiLayer').appendChild(damageTextContainer);

window.spawnDamageText = function(entity, amount) {
    const el = document.createElement('div');
    el.className = 'damage-text';
    el.innerText = amount;
    damageTextContainer.appendChild(el);

    const updatePosition = () => {
        if (entity.isDead || !entity.mesh) {
            el.remove();
            return;
        }

        const pos3D = new THREE.Vector3();
        entity.mesh.getWorldPosition(pos3D);
        pos3D.y += 1.8; // Position text above head

        // Project 3D coordinate to 2D screen coordinate
        pos3D.project(camera);

        const x = (pos3D.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-(pos3D.y * 0.5) + 0.5) * window.innerHeight;

        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
    };

    updatePosition();

    setTimeout(() => {
        el.remove();
    }, 800);

    activeDamageTexts.push({ element: el, updateFn: updatePosition });
};

window.spawnGoldText = function(entity, amount) {
    const el = document.createElement('div');
    el.className = 'damage-text gold';
    el.innerText = `+${amount}G`;
    damageTextContainer.appendChild(el);

    const updatePosition = () => {
        if (entity.isDead || !entity.mesh) {
            el.remove();
            return;
        }
        const pos3D = new THREE.Vector3();
        entity.mesh.getWorldPosition(pos3D);
        pos3D.y += 2.1; // slightly higher
        pos3D.project(camera);
        const x = (pos3D.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-(pos3D.y * 0.5) + 0.5) * window.innerHeight;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
    };
    updatePosition();
    setTimeout(() => {
        el.remove();
    }, 1200);
    activeDamageTexts.push({ element: el, updateFn: updatePosition });
};

window.spawnXpText = function(entity, amount) {
    const el = document.createElement('div');
    el.className = 'damage-text xp';
    el.innerText = `+${amount}XP`;
    damageTextContainer.appendChild(el);

    const updatePosition = () => {
        if (entity.isDead || !entity.mesh) {
            el.remove();
            return;
        }
        const pos3D = new THREE.Vector3();
        entity.mesh.getWorldPosition(pos3D);
        pos3D.y += 2.4; // even higher to avoid overlap
        pos3D.project(camera);
        const x = (pos3D.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-(pos3D.y * 0.5) + 0.5) * window.innerHeight;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
    };
    updatePosition();
    setTimeout(() => {
        el.remove();
    }, 1200);
    activeDamageTexts.push({ element: el, updateFn: updatePosition });
};

window.playMobaAnnouncement = function(title, subtitle = '', type = 'gold') {
    const parent = document.getElementById('mobaAnnouncer');
    if (!parent) return;

    // Clear existing to avoid overlap
    parent.innerHTML = '';

    const el = document.createElement('div');
    el.className = `moba-toast moba-toast-${type} kill-${type}`;
    
    let html = `<div>${title}</div>`;
    if (subtitle) {
        html += `<div class="moba-toast-sub">${subtitle}</div>`;
    }
    el.innerHTML = html;

    parent.appendChild(el);

    setTimeout(() => {
        el.remove();
    }, 3800);
};

const activeVFX = [];

window.spawnLevelUpParticles = function(entity) {
    const particleCount = 45;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const particleData = [];

    const startPos = entity.mesh.position.clone();

    for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 0.9;
        const x = startPos.x + Math.sin(angle) * radius;
        const z = startPos.z + Math.cos(angle) * radius;
        const y = startPos.y;

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        particleData.push({
            index: i,
            angle: angle,
            radius: radius,
            speedY: 2.2 + Math.random() * 1.8,
            speedRad: 0.15 + Math.random() * 0.25,
            life: 1.0,
            maxLife: 1.0
        });
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const particleMat = new THREE.PointsMaterial({
        color: '#fbbf24',
        size: 0.28,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const particleSystem = new THREE.Points(particleGeo, particleMat);
    scene.add(particleSystem);

    activeVFX.push({
        type: 'LEVEL_UP',
        system: particleSystem,
        data: particleData,
        entity: entity,
        update: (dt) => {
            let allDead = true;
            const posAttr = particleSystem.geometry.attributes.position;
            const currentPos = entity.mesh.position;

            for (let i = 0; i < particleCount; i++) {
                const data = particleData[i];
                if (data.life <= 0) continue;

                data.life -= dt;
                if (data.life > 0) {
                    allDead = false;
                    const progress = 1.0 - (data.life / data.maxLife);
                    const y = currentPos.y + progress * data.speedY;
                    const currentRadius = data.radius + progress * data.speedRad;
                    const x = currentPos.x + Math.sin(data.angle) * currentRadius;
                    const z = currentPos.z + Math.cos(data.angle) * currentRadius;

                    posAttr.setXYZ(i, x, y, z);
                } else {
                    posAttr.setXYZ(i, 0, -9999, 0);
                }
            }
            posAttr.needsUpdate = true;

            const maxLifeRemaining = Math.max(...particleData.map(d => d.life));
            particleMat.opacity = Math.max(0, maxLifeRemaining);

            return !allDead;
        },
        destroy: () => {
            scene.remove(particleSystem);
            particleGeo.dispose();
            particleMat.dispose();
        }
    });
};

// ==========================================
// Ultimate Skill (R) Cinematic Helpers
// ==========================================
function initCinematicStyles() {
    if (document.getElementById('ultimate-cinematic-styles')) return;
    const styleEl = document.createElement('style');
    styleEl.id = 'ultimate-cinematic-styles';
    styleEl.textContent = `
    @keyframes cinematic-fade-in {
        0% { opacity: 0; transform: scale(1.1); filter: blur(10px); }
        10% { opacity: 1; transform: scale(1.0); filter: blur(0px); }
        90% { opacity: 1; transform: scale(0.98); filter: blur(0px); }
        100% { opacity: 0; transform: scale(0.9); filter: blur(10px); }
    }
    @keyframes letter-spread {
        0% { letter-spacing: 2px; }
        100% { letter-spacing: 12px; }
    }
    @keyframes bar-grow {
        0% { width: 0%; }
        100% { width: 100%; }
    }
    .ultimate-cinematic-container {
        position: fixed;
        top: 0; left: 0; width: 100vw; height: 100vh;
        display: flex; flex-direction: column; justify-content: center; align-items: center;
        background: radial-gradient(circle, rgba(16, 14, 43, 0) 35%, rgba(10, 8, 30, 0.75) 100%);
        pointer-events: none;
        z-index: 10000;
        font-family: 'Outfit', 'Inter', sans-serif;
        color: #fff;
        animation: cinematic-fade-in 3.0s forwards;
    }
    .ultimate-cinematic-hero-name {
        font-size: 1.1rem;
        font-weight: 600;
        text-transform: uppercase;
        color: #94a3b8;
        letter-spacing: 6px;
        margin-bottom: 0.5rem;
        text-shadow: 0 0 10px rgba(0,0,0,0.8);
    }
    .ultimate-cinematic-skill-wrapper {
        position: relative;
        padding: 0.5rem 3rem;
        display: flex;
        flex-direction: column;
        align-items: center;
    }
    .ultimate-cinematic-skill-name {
        font-size: 3.2rem;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 4px;
        text-align: center;
        animation: letter-spread 3.0s ease-out forwards;
    }
    .ultimate-cinematic-bar {
        height: 3px;
        width: 0%;
        margin-top: 1rem;
        animation: bar-grow 2.6s cubic-bezier(0.1, 0.8, 0.25, 1) forwards;
        animation-delay: 0.2s;
    }
    .ultimate-cinematic-letterbox-top, .ultimate-cinematic-letterbox-bottom {
        position: fixed;
        left: 0; width: 100vw; height: 12vh;
        background: #000;
        z-index: 9999;
        transition: transform 0.5s cubic-bezier(0.1, 0.8, 0.25, 1);
        pointer-events: none;
    }
    .ultimate-cinematic-letterbox-top {
        top: 0;
        transform: translateY(-100%);
        box-shadow: 0 5px 25px rgba(0,0,0,0.8);
    }
    .ultimate-cinematic-letterbox-bottom {
        bottom: 0;
        transform: translateY(100%);
        box-shadow: 0 -5px 25px rgba(0,0,0,0.8);
    }
    .ultimate-cinematic-letterbox-top.visible {
        transform: translateY(0);
    }
    .ultimate-cinematic-letterbox-bottom.visible {
        transform: translateY(0);
    }
    `;
    document.head.appendChild(styleEl);
}
initCinematicStyles();

function canTriggerR(hero, targetPos) {
    const rSkill = hero.skills?.R;
    if (!rSkill || !rSkill.isLearned() || !rSkill.isReady() || hero.state.mp < rSkill.manaCost) {
        return false;
    }
    
    // Garen specific check
    if (hero.id === 'garen') {
        let closest = null;
        let minDist = rSkill.range;
        if (hero.entityManager) {
            for (const ent of hero.entityManager.getEntities()) {
                if (ent.isDead || ent.team === hero.team) continue;
                const ep = ent.body ? ent.body.position : ent.mesh.position;
                const dx = ep.x - targetPos.x;
                const dz = ep.z - targetPos.z;
                const d = Math.sqrt(dx*dx + dz*dz);
                if (d < minDist) { minDist = d; closest = ent; }
            }
        }
        if (!closest) {
            console.log(`[Garen] R check: No target in range.`);
            return false;
        }
    }
    
    // Yasuo specific check
    if (hero.id === 'yasuo') {
        let knockedTarget = null;
        let minDist = rSkill.range;
        if (hero.entityManager) {
            for (const ent of hero.entityManager.getEntities()) {
                if (ent.isDead || ent.team === hero.team || !ent.isKnockedUp) continue;
                const ep  = ent.body ? ent.body.position : ent.mesh.position;
                const dx  = ep.x - targetPos.x, dz = ep.z - targetPos.z;
                const d   = Math.sqrt(dx*dx + dz*dz);
                if (d < minDist) { minDist = d; knockedTarget = ent; }
            }
        }
        if (!knockedTarget) {
            console.log(`[Yasuo] R check: No knocked-up target in range.`);
            return false;
        }
    }
    
    return true;
}

function applyCinematicLighting(hero) {
    window.originalLightState = {
        ambientIntensity: ambientLight.intensity,
        hemiIntensity: hemiLight.intensity,
        dirIntensity: dirLight.intensity
    };
    
    ambientLight.intensity = 0.05;
    hemiLight.intensity = 0.05;
    dirLight.intensity = 0.15;
    
    let spotColor = '#ffffff';
    if (hero.id === 'garen') spotColor = '#fbbf24';
    if (hero.id === 'ashe') spotColor = '#22d3ee';
    if (hero.id === 'yasuo') spotColor = '#c084fc';
    if (hero.id === 'ronaldo') spotColor = '#f43f5e';
    if (hero.id === 'goku') spotColor = '#38bdf8';
    if (hero.id === 'sontung') spotColor = '#f43f5e';
    
    const spot = new THREE.SpotLight(spotColor, 18, 20, Math.PI / 4, 0.5, 1);
    spot.position.set(hero.mesh.position.x, hero.mesh.position.y + 8.5, hero.mesh.position.z);
    spot.target = hero.mesh;
    scene.add(spot);
    
    window.cinematicSpotlight = spot;
}

function restoreCinematicLighting() {
    if (window.originalLightState) {
        ambientLight.intensity = window.originalLightState.ambientIntensity;
        hemiLight.intensity = window.originalLightState.hemiIntensity;
        dirLight.intensity = window.originalLightState.dirIntensity;
        window.originalLightState = null;
    }
    if (window.cinematicSpotlight) {
        scene.remove(window.cinematicSpotlight);
        window.cinematicSpotlight = null;
    }
}

function spawnCinematicAura(hero) {
    const group = new THREE.Group();
    hero.scene.add(group);
    
    const cylinderGeo = new THREE.CylinderGeometry(1.2, 1.2, 3.5, 32, 1, true);
    const cylinderMat = new THREE.MeshBasicMaterial({
        color: '#f8fafc',
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
    
    let auraColor = '#00f0ff';
    if (hero.id === 'garen') auraColor = '#fbbf24';
    if (hero.id === 'ashe') auraColor = '#00f0ff';
    if (hero.id === 'yasuo') auraColor = '#a855f7';
    if (hero.id === 'ronaldo') auraColor = '#e11d48';
    if (hero.id === 'goku') auraColor = '#38bdf8';
    if (hero.id === 'sontung') auraColor = '#f43f5e';
    
    cylinderMat.color.set(auraColor);
    const auraCylinder = new THREE.Mesh(cylinderGeo, cylinderMat);
    auraCylinder.position.set(0, 1.75, 0);
    group.add(auraCylinder);
    
    const ringGeo = new THREE.RingGeometry(0.8, 1.1, 32);
    const ringMat = new THREE.MeshBasicMaterial({
        color: auraColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
    
    const ring1 = new THREE.Mesh(ringGeo, ringMat);
    ring1.rotation.x = -Math.PI / 2;
    ring1.position.set(0, 0.1, 0);
    group.add(ring1);
    
    const ring2 = ring1.clone();
    ring2.position.set(0, 1.5, 0);
    group.add(ring2);
    
    const shockwaves = [];
    let lastShockwaveSpawn = 0;
    
    window.cinematicAura = {
        group,
        cylinder: auraCylinder,
        ring1,
        ring2,
        hero,
        update: (dt) => {
            group.position.copy(hero.mesh.position);
            auraCylinder.rotation.y += dt * 3.0;
            ring1.rotation.z -= dt * 2.0;
            ring1.scale.setScalar(1.0 + Math.sin(Date.now() * 0.01) * 0.15);
            ring2.rotation.z += dt * 1.5;
            
            const timer = window.ultimateCinematicTimer;
            if (timer > 2.5) {
                const t = (3.0 - timer) / 0.5;
                cylinderMat.opacity = t * 0.45;
                ringMat.opacity = t * 0.75;
            } else if (timer < 0.5) {
                const t = timer / 0.5;
                cylinderMat.opacity = t * 0.45;
                ringMat.opacity = t * 0.75;
            } else {
                cylinderMat.opacity = 0.45;
                ringMat.opacity = 0.75;
            }
            
            // Spawn expanding shockwave every 0.6 seconds
            if (Date.now() - lastShockwaveSpawn > 600) {
                lastShockwaveSpawn = Date.now();
                const swGeo = new THREE.RingGeometry(0.4, 0.6, 32);
                const swMat = new THREE.MeshBasicMaterial({
                    color: auraColor,
                    side: THREE.DoubleSide,
                    transparent: true,
                    opacity: 0.8,
                    depthWrite: false,
                    blending: THREE.AdditiveBlending
                });
                const swMesh = new THREE.Mesh(swGeo, swMat);
                swMesh.rotation.x = -Math.PI / 2;
                swMesh.position.copy(hero.mesh.position);
                swMesh.position.y += 0.15;
                hero.scene.add(swMesh);
                
                shockwaves.push({
                    mesh: swMesh,
                    geo: swGeo,
                    mat: swMat,
                    scale: 1.0,
                    opacity: 0.8
                });
            }
            
            // Update shockwaves
            for (let i = shockwaves.length - 1; i >= 0; i--) {
                const sw = shockwaves[i];
                sw.scale += dt * 4.5;
                sw.opacity -= dt * 1.5;
                sw.mesh.scale.setScalar(sw.scale);
                sw.mat.opacity = Math.max(0, sw.opacity);
                if (sw.opacity <= 0) {
                    hero.scene.remove(sw.mesh);
                    sw.geo.dispose();
                    sw.mat.dispose();
                    shockwaves.splice(i, 1);
                }
            }
        },
        destroy: () => {
            hero.scene.remove(group);
            cylinderGeo.dispose();
            cylinderMat.dispose();
            ringGeo.dispose();
            ringMat.dispose();
            shockwaves.forEach(sw => {
                hero.scene.remove(sw.mesh);
                sw.geo.dispose();
                sw.mat.dispose();
            });
        }
    };
}

function getSkillGlowStyle(hero) {
    let colors = 'linear-gradient(135deg, #ffe259 0%, #ffa751 100%)';
    let shadowColor = 'rgba(255, 167, 81, 0.5)';
    if (hero.id === 'garen') {
        colors = 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)';
        shadowColor = 'rgba(217, 119, 6, 0.6)';
    } else if (hero.id === 'ashe') {
        colors = 'linear-gradient(135deg, #22d3ee 0%, #06b6d4 100%)';
        shadowColor = 'rgba(6, 182, 212, 0.6)';
    } else if (hero.id === 'yasuo') {
        colors = 'linear-gradient(135deg, #c084fc 0%, #a855f7 100%)';
        shadowColor = 'rgba(168, 85, 247, 0.6)';
    } else if (hero.id === 'ronaldo') {
        colors = 'linear-gradient(135deg, #fda4af 0%, #f43f5e 100%)';
        shadowColor = 'rgba(244, 63, 94, 0.6)';
    } else if (hero.id === 'goku') {
        colors = 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)';
        shadowColor = 'rgba(2, 132, 199, 0.6)';
    } else if (hero.id === 'sontung') {
        colors = 'linear-gradient(135deg, #f43f5e 0%, #be123c 100%)';
        shadowColor = 'rgba(190, 18, 60, 0.6)';
    }
    return `background: ${colors}; -webkit-background-clip: text; -webkit-text-fill-color: transparent; text-shadow: 0 0 25px ${shadowColor};`;
}

function getBarColorStyle(hero) {
    let colors = 'linear-gradient(90deg, transparent, #ffe259, #ffa751, transparent)';
    let shadow = '0 0 10px #ffa751';
    if (hero.id === 'ashe') {
        colors = 'linear-gradient(90deg, transparent, #22d3ee, #06b6d4, transparent)';
        shadow = '0 0 10px #06b6d4';
    } else if (hero.id === 'yasuo') {
        colors = 'linear-gradient(90deg, transparent, #c084fc, #a855f7, transparent)';
        shadow = '0 0 10px #a855f7';
    } else if (hero.id === 'ronaldo') {
        colors = 'linear-gradient(90deg, transparent, #fda4af, #f43f5e, transparent)';
        shadow = '0 0 10px #f43f5e';
    } else if (hero.id === 'goku') {
        colors = 'linear-gradient(90deg, transparent, #38bdf8, #0284c7, transparent)';
        shadow = '0 0 10px #0284c7';
    } else if (hero.id === 'sontung') {
        colors = 'linear-gradient(90deg, transparent, #f43f5e, #be123c, transparent)';
        shadow = '0 0 10px #be123c';
    }
    return `background: ${colors}; box-shadow: ${shadow};`;
}

function showCinematicUI(hero) {
    const topBar = document.createElement('div');
    topBar.className = 'ultimate-cinematic-letterbox-top';
    const bottomBar = document.createElement('div');
    bottomBar.className = 'ultimate-cinematic-letterbox-bottom';
    
    document.body.appendChild(topBar);
    document.body.appendChild(bottomBar);
    
    requestAnimationFrame(() => {
        topBar.classList.add('visible');
        bottomBar.classList.add('visible');
    });
    
    window.cinematicLetterboxes = [topBar, bottomBar];

    const overlay = document.createElement('div');
    overlay.className = 'ultimate-cinematic-container';
    
    const skillName = hero.skills?.R?.name || 'ULTIMATE';
    const heroName = hero.name || 'HERO';
    
    overlay.innerHTML = `
        <div style="font-size: 0.8rem; letter-spacing: 10px; color: rgba(255,255,255,0.4); text-transform: uppercase; margin-bottom: 0.25rem;">Ultimate Cast</div>
        <div class="ultimate-cinematic-hero-name">${heroName}</div>
        <div class="ultimate-cinematic-skill-wrapper">
            <div class="ultimate-cinematic-skill-name" style="${getSkillGlowStyle(hero)}">${skillName}</div>
            <div class="ultimate-cinematic-bar" style="${getBarColorStyle(hero)}"></div>
        </div>
    `;
    
    document.body.appendChild(overlay);
    window.cinematicOverlayElement = overlay;
}

function triggerUltimateCinematic(hero, targetPos) {
    if (window.ultimateCinematicActive) return;
    
    window.ultimateCinematicActive = true;
    window.ultimateCinematicHero = hero;
    window.ultimateCinematicTarget = targetPos.clone();
    window.ultimateCinematicTimer = 3.0;
    
    if (hero.body) {
        hero.body.velocity.set(0, 0, 0);
        hero.body.angularVelocity.set(0, 0, 0);
    }
    
    if (window.soundGenerator) {
        window.soundGenerator.generateSkillSound(hero.mesh.position, 120, 950, 'sawtooth', 3.0, 0.45);
        window.soundGenerator.generateSkillSound(hero.mesh.position, 65, 65, 'triangle', 3.0, 0.6);
    }
    
    applyCinematicLighting(hero);
    spawnCinematicAura(hero);
    showCinematicUI(hero);
}

function setupShop() {
    const shopPanel = document.getElementById('shopPanel');
    const shopCloseBtn = document.getElementById('shopCloseBtn');
    const shopItemGrid = document.getElementById('shopItemGrid');

    const categories = {
        damage: ['long_sword', 'bf_sword', 'infinity_edge', 'dagger', 'zeal'],
        defense: ['ruby', 'potion', 'elixir'],
        boots: ['boots', 'zeal']
    };

    function renderShopItems(tabFilter = 'all') {
        shopItemGrid.innerHTML = '';
        shopItems.forEach(item => {
            if (tabFilter !== 'all') {
                const isMatch = categories[tabFilter] && categories[tabFilter].includes(item.id);
                if (!isMatch) return;
            }

            const card = document.createElement('div');
            card.className = 'item-card';
            card.dataset.id = item.id;
            card.innerHTML = `
                <div class="item-details">
                    <span class="item-name">${item.name}</span>
                    <span class="item-desc">${item.desc}</span>
                </div>
                <div class="item-buy-action">
                    <span class="item-price">${item.cost}g</span>
                    <button class="buy-btn" data-id="${item.id}" data-cost="${item.cost}">Buy</button>
                </div>
            `;
            shopItemGrid.appendChild(card);
        });
    }

    renderShopItems('all');

    // Tab buttons event listeners
    const tabBtns = document.querySelectorAll('.shop-tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderShopItems(btn.dataset.tab);
        });
    });

    // Hover Tooltips
    const tooltip = document.getElementById('shopTooltip');
    shopItemGrid.addEventListener('mouseover', (e) => {
        const card = e.target.closest('.item-card');
        if (card) {
            const itemId = card.dataset.id;
            const item = shopItems.find(i => i.id === itemId);
            if (item && tooltip) {
                tooltip.style.display = 'block';
                tooltip.innerHTML = `
                    <div class="tooltip-title">${item.name}</div>
                    <div class="tooltip-cost">Giá: ${item.cost} vàng</div>
                    <div class="tooltip-desc">${item.desc}</div>
                `;
            }
        }
    });

    shopItemGrid.addEventListener('mousemove', (e) => {
        if (tooltip && tooltip.style.display === 'block') {
            const width = tooltip.offsetWidth;
            const height = tooltip.offsetHeight;
            let x = e.clientX + 15;
            let y = e.clientY + 15;
            if (x + width > window.innerWidth) x = e.clientX - width - 15;
            if (y + height > window.innerHeight) y = e.clientY - height - 15;
            tooltip.style.left = `${x}px`;
            tooltip.style.top = `${y}px`;
        }
    });

    shopItemGrid.addEventListener('mouseout', (e) => {
        const card = e.target.closest('.item-card');
        if (card && tooltip) {
            tooltip.style.display = 'none';
        }
    });

    shopItemGrid.addEventListener('click', (e) => {
        if (e.target.classList.contains('buy-btn')) {
            const itemId = e.target.dataset.id;
            const item = shopItems.find(i => i.id === itemId);
            if (item && playerHero.state.buyItem(item)) {
                announce(`Purchased ${item.name}!`);
            }
        }
    });

    // Wire up inventory selling and active item clicking
    const inventoryHud = document.getElementById('inventoryHud');
    inventoryHud.addEventListener('click', (e) => {
        const slotEl = e.target.closest('.inventory-slot');
        if (slotEl) {
            const slotIdx = parseInt(slotEl.dataset.slot);
            const item = playerHero.state.inventory.slots[slotIdx];
            if (item) {
                const isShopOpen = shopPanel.classList.contains('visible');
                if (isShopOpen) {
                    const name = item.name;
                    if (playerHero.state.sellItem(slotIdx)) {
                        announce(`Sold ${name}!`);
                    }
                } else if (item.active) {
                    const name = item.name;
                    if (playerHero.state.useItem(slotIdx)) {
                        announce(`🔮 Activated ${name}!`);
                    }
                }
            }
        }
    });

    // Close on Close button
    shopCloseBtn.addEventListener('click', () => {
        shopPanel.classList.remove('visible');
        if (tooltip) tooltip.style.display = 'none';
    });

    // Open Shop on stats panel click
    const hudRightStats = document.getElementById('hudRightStats');
    if (hudRightStats) {
        hudRightStats.addEventListener('click', () => {
            shopPanel.classList.toggle('visible');
            if (tooltip) tooltip.style.display = 'none';
        });
    }

    window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyB') {
            shopPanel.classList.toggle('visible');
            if (tooltip) tooltip.style.display = 'none';
        }
    });
}

setupShop();

// ==========================================
// 10. Main Loop Execution
// ==========================================
const fixedTimeStep = 1 / 60;
let accumulator = 0;
let lastTime = 0;
let lastLoggedBudgetWarning = 0;
let minimapRenderCounter = 0;
const BUDGET_WARNING_THRESHOLD_MS = 16.67; // 60 FPS frame budget (16.67ms)

function tick(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const realDt = Math.min((timestamp - lastTime) / 1000, 0.1);
    lastTime = timestamp;

    try {
        let speedMultiplier = 1.0;
    if (window.ultimateCinematicActive) {
        speedMultiplier = 0.20; // 5x slow motion
        window.ultimateCinematicTimer -= realDt;
        if (window.cinematicAura) {
            window.cinematicAura.update(realDt);
        }
        if (window.ultimateCinematicTimer <= 0) {
            window.ultimateCinematicActive = false;
            if (window.cinematicAura) {
                window.cinematicAura.destroy();
                window.cinematicAura = null;
            }
            if (window.cinematicOverlayElement) {
                window.cinematicOverlayElement.remove();
                window.cinematicOverlayElement = null;
            }
            if (window.cinematicLetterboxes) {
                window.cinematicLetterboxes.forEach(bar => {
                    bar.classList.remove('visible');
                    setTimeout(() => bar.remove(), 500);
                });
                window.cinematicLetterboxes = null;
            }
            restoreCinematicLighting();
            if (window.cinematicIntroActive) {
                // Return smoothly to cinematic intro camera
            } else {
                activeCameraFollow.snapToTarget();
                activeCameraFollow.shake(1.5, 0.7);
            }
            
            const hero = window.ultimateCinematicHero;
            const targetPos = window.ultimateCinematicTarget;
            if (hero && hero.castR) {
                hero.castR(targetPos);
            }
        }
    }
    const deltaTime = realDt * speedMultiplier;

    if (window.gameIsOver && !window.cinematicIntroActive) {
        renderer.render(scene, camera);
        
        // Rate limit minimap rendering when game is over
        minimapRenderCounter++;
        if (minimapRenderCounter >= 30) {
            minimapRenderer.render(scene, minimapCamera);
            minimapRenderCounter = 0;
        }
        
        requestAnimationFrame(tick);
        return;
    }

    const startTime = performance.now();
    
    // Physics ticks
    accumulator += deltaTime;
    while (accumulator >= fixedTimeStep) {
        entityManager.syncPreviousStates();

        if (!window.gameIsOver) {
            window.gameElapsedTime = (window.gameElapsedTime || 0) + fixedTimeStep;
        }

        // ── Enemy Manager, Minion Manager & Spells ──────────────────────────
        if (window.cinematicIntroActive && window.cinematicIntroInstance) {
            window.cinematicIntroInstance.update(fixedTimeStep);
        } else {
            if (enemyManager) {
                enemyManager.update(fixedTimeStep, playerHero);
            }
            if (minionManager) {
                minionManager.update(fixedTimeStep);
            }
        }
        if (spellManager) {
            spellManager.update(fixedTimeStep);
        }

        // ── AI ticks: Minions ──────────────────────────────────────────────
        for (const entity of entityManager.entities.values()) {
            if (entity instanceof Minion) {
                entity.executeAI(entityManager);
            }
        }

        // ── AI ticks: Jungle monsters ──────────────────────────────────────
        const triggerEntities = entityManager.getEntities().filter(e => !e.isDead && e.team !== 'NEUTRAL');
        jungleCampManager.update(fixedTimeStep, triggerEntities);
        jungleCampManager.executeAI(entityManager);

        // ── Steer & update entities ────────────────────────────────────────
        entityManager.update(fixedTimeStep);

        // ── Projectiles ────────────────────────────────────────────────────
        projectileSystem.update(fixedTimeStep, entityManager.getEntities());

        // ── Step Cannon-es ─────────────────────────────────────────────────
        world.step(fixedTimeStep);

        accumulator -= fixedTimeStep;
    }

    // Render Interpolation
    const alpha = accumulator / fixedTimeStep;
    entityManager.interpolateAll(alpha);

    // Camera follow updates
    if (window.ultimateCinematicActive) {
        const hero = window.ultimateCinematicHero;
        if (hero && hero.mesh) {
            const theta = hero._getBodyRotationY();
            const dir = new THREE.Vector3(-Math.sin(theta), 0, -Math.cos(theta));
            const right = new THREE.Vector3(-dir.z, 0, dir.x);
            
            const facePos = hero.mesh.position.clone();
            facePos.y += 1.25; // height of head
            
            const elapsed = 3.0 - window.ultimateCinematicTimer;
            
            // Rapid zoom-in first 0.6s, then slow creep closer
            const distance = elapsed < 0.6
                ? THREE.MathUtils.lerp(6.0, 1.4, elapsed / 0.6)
                : 1.4 - (elapsed - 0.6) * 0.05;
                
            // Subtle slow drift (handheld effect)
            const driftY = Math.sin(elapsed * 2.5) * 0.03;
            const driftX = Math.cos(elapsed * 1.8) * 0.03;
            
            const targetCamPos = facePos.clone()
                .addScaledVector(dir, distance)
                .addScaledVector(right, 0.6); // slightly inclined
            targetCamPos.y += 0.25;
            
            camera.position.lerp(targetCamPos, 0.12);
            
            // Apply organic handheld drift
            camera.position.x += driftX;
            camera.position.y += driftY;
            
            // Rising vibration intensity as ultimate build-up reaches climax
            const shakeIntensity = 0.005 + (elapsed / 3.0) * 0.035;
            camera.position.x += (Math.random() - 0.5) * shakeIntensity;
            camera.position.y += (Math.random() - 0.5) * shakeIntensity;
            camera.position.z += (Math.random() - 0.5) * shakeIntensity;
            
            const targetLookAt = facePos.clone();
            if (!window.cinematicLookAtAnchor) {
                window.cinematicLookAtAnchor = camera.position.clone().addScaledVector(new THREE.Vector3(0, 0, -1), 10);
            }
            window.cinematicLookAtAnchor.lerp(targetLookAt, 0.12);
            camera.lookAt(window.cinematicLookAtAnchor);
        }
    } else {
        if (window.cinematicIntroActive && window.cinematicIntroInstance) {
            // Handled by CinematicIntro update
        } else {
            activeCameraFollow.update(deltaTime);
        }
        window.cinematicLookAtAnchor = null;
    }

    // Update active VFX
    for (let i = activeVFX.length - 1; i >= 0; i--) {
        const vfx = activeVFX[i];
        const keep = vfx.update(deltaTime);
        if (!keep) {
            vfx.destroy();
            activeVFX.splice(i, 1);
        }
    }

    if (vfxManager) {
        vfxManager.update(deltaTime);
    }

    if (window.nebulaVFXManager) {
        window.nebulaVFXManager.update(deltaTime);
    }

    // ── Stealth Grass Zone detection loop ─────────────────────────────────
    for (const entity of entityManager.entities.values()) {
        if (entity.entityType === 'HERO') {
            entity.isStealth = false;
            entity.stealthZoneId = null;
        }
    }
    if (window.stealthZones) {
        for (const zone of window.stealthZones) {
            for (const entity of entityManager.entities.values()) {
                if (entity.entityType === 'HERO' && !entity.isDead && entity.mesh) {
                    const pos = entity.mesh.position;
                    if (zone.box.containsPoint(pos)) {
                        entity.isStealth = true;
                        entity.stealthZoneId = zone.id;
                    }
                }
            }
        }
    }

    // Update click ring animation
    updateClickIndicator(deltaTime);

    // Map HP bars billboards
    updateHpBarsBillboard();

    // Update floating damage texts positions
    for (let i = activeDamageTexts.length - 1; i >= 0; i--) {
        const item = activeDamageTexts[i];
        if (item.element.parentNode) {
            item.updateFn();
        } else {
            activeDamageTexts.splice(i, 1);
        }
    }

    // HUD is now updated reactively via events; no need to poll every frame!

    // Tick hero respawn countdowns
    tickRespawnSystem(deltaTime);

    // Custom cursor hover detection
    if (inputController.cursorEntityId) {
        document.body.classList.add('cursor-attack');
        document.body.classList.remove('cursor-move');
    } else {
        document.body.classList.add('cursor-move');
        document.body.classList.remove('cursor-attack');
    }

    // Render 3D Scene
    renderer.render(scene, camera);

    // Render Mini-map 3D Scene (rate limited to once every 30 frames for a massive performance boost)
    minimapRenderCounter++;
    if (minimapRenderCounter >= 30) {
        minimapRenderer.render(scene, minimapCamera);
        minimapRenderCounter = 0;
    }

    // Update Mini-map 2D Overlay Markers
    const minimapOverlay = document.getElementById('minimapOverlay');
    if (minimapOverlay) {
        const ctx = minimapOverlay.getContext('2d');
        ctx.clearRect(0, 0, 180, 180);
        
        const scalePos = (wx, wz) => {
            const u = ((wx + 30) / 60) * 180;
            const v = ((wz + 30) / 60) * 180;
            return { u, v };
        };
        
        for (const entity of entityManager.entities.values()) {
            if (entity.isDead || !entity.mesh) continue;
            
            const pos = entity.mesh.position;
            const screenPos = scalePos(pos.x, pos.z);
            
            let color = '#3b82f6'; // Allied default blue
            let size = 4;
            
            if (entity === playerHero) {
                color = '#10b981'; // Player hero green
                size = 6;
            } else if (entity.entityType === 'HERO') {
                color = entity.team === 'BLUE' ? '#3b82f6' : '#ef4444'; // Blue vs Red heroes
                size = 5;
            } else if (entity.entityType === 'TOWER' || entity instanceof Structure) {
                color = entity.team === 'BLUE' ? '#1d4ed8' : '#b91c1c'; // Deep blue / deep red towers
                size = 7;
            } else if (entity.entityType === 'MINION') {
                color = entity.team === 'BLUE' ? '#60a5fa' : '#f87171'; // Light blue / light red minions
                size = 3;
            } else if (entity.entityType === 'MONSTER') {
                color = '#eab308'; // Neutral monster yellow
                size = 4.5;
            }
            
            ctx.beginPath();
            ctx.arc(screenPos.u, screenPos.v, size, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = '#000000';
            ctx.stroke();
        }
    }

    // Performance Budget Check
    const endTime = performance.now();
    const frameDuration = endTime - startTime;
    if (frameDuration > BUDGET_WARNING_THRESHOLD_MS) {
        const now = performance.now();
        if (now - lastLoggedBudgetWarning > 2000) { // Rate limit warnings to once per 2 seconds
            console.warn(`[Performance Budget] Frame took ${frameDuration.toFixed(2)}ms (Target: <${BUDGET_WARNING_THRESHOLD_MS.toFixed(2)}ms). Possible framerate drop!`);
            lastLoggedBudgetWarning = now;
        }
    }
    } catch (e) {
        console.error("CRITICAL TICK ERROR:", e);
    }

    requestAnimationFrame(tick);
}

// Expose managers for console debugging.
window.minionManager      = null;
window.jungleCampManager  = jungleCampManager;
window.pathfinding        = pathfinding;
window.camera             = camera;
window.triggerUltimateCinematic = triggerUltimateCinematic;

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Setup Cinematic Intro
const cinematicIntroInstance = new CinematicIntro({
    scene,
    world,
    entityManager,
    projectileSystem,
    pathfinder: pathfinding,
    navZoneId: NAV_ZONE_ID,
    createTowerEntity,
    createNexusBase,
    spawnBossDragon,
    createEntityPhysics,
    registerHpBar,
    onSkip: () => {
        // Show character selection lobby on skip
        const selectOverlay = document.getElementById('charSelectOverlay');
        if (selectOverlay) {
            selectOverlay.style.display = 'flex';
            setTimeout(() => {
                selectOverlay.style.opacity = '1';
            }, 50);
        }
        
        // Reset camera to lobby perspective
        camera.position.set(0, 18, 12);
        camera.lookAt(new THREE.Vector3(0, 0, 0));
        if (window.cameraFollow) {
            window.cameraFollow._anchor.set(0, 0, 0);
        }
    }
});
window.cinematicIntroInstance = cinematicIntroInstance;

// Automatically start Cinematic Intro
setTimeout(() => {
    cinematicIntroInstance.start();
}, 200);

// Start loop
requestAnimationFrame(tick);
