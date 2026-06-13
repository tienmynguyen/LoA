import { BaseEntity } from './src/entities/BaseEntity.js';
import { EntityManager } from './src/entities/EntityManager.js';

// ==========================================
// 1. Mocking Three.js and Cannon.js
// ==========================================
class MockMesh {
    constructor(name) {
        this.name = name;
        this.position = { x: 0, y: 0, z: 0 };
        this.quaternion = { x: 0, y: 0, z: 0, w: 1 };
    }
}

class MockBody {
    constructor(id) {
        this.id = id;
        this.position = { x: 0, y: 0, z: 0 };
        this.quaternion = { x: 0, y: 0, z: 0, w: 1 };
        this.velocity = { x: 0, y: 0, z: 0, set: (x, y, z) => { this.velocity.x = x; this.velocity.y = y; this.velocity.z = z; } };
        this.angularVelocity = { x: 0, y: 0, z: 0, set: (x, y, z) => { this.angularVelocity.x = x; this.angularVelocity.y = y; this.angularVelocity.z = z; } };
    }
}

const mockScene = {
    add: (mesh) => console.log(`   [THREE.Scene] Added visual mesh: "${mesh.name}"`),
    remove: (mesh) => console.log(`   [THREE.Scene] Removed visual mesh: "${mesh.name}"`)
};

const mockPhysicsWorld = {
    addBody: (body) => console.log(`   [CANNON.World] Added physics body: ID ${body.id}`),
    removeBody: (body) => console.log(`   [CANNON.World] Removed physics body: ID ${body.id}`)
};

// ==========================================
// 2. Setup Simulation
// ==========================================
console.log('=== MOBA 3D ENGINE ARCHITECTURE DEMO ===\n');

const manager = new EntityManager(mockScene, mockPhysicsWorld);

// Create Hero: Garen (BLUE Team)
const garenMesh = new MockMesh('Garen_Model');
const garenBody = new MockBody('Garen_Phys');
garenBody.position = { x: 0, y: 0, z: 0 };

const heroGaren = new BaseEntity('hero_garen', 'Garen', {
    team: 'BLUE',
    entityType: 'HERO',
    mesh: garenMesh,
    body: garenBody,
    statsConfig: {
        baseHp: 620,
        growthHp: 84,
        baseAd: 66,
        growthAd: 4.5,
        baseArmor: 36,
        growthArmor: 3.0,
        baseMoveSpeed: 340
    }
});

// Bind level-up HUD callback
heroGaren.state.onLevelUp = (newLvl) => {
    console.log(`\n🎉 HUD NOTIFICATION: ${heroGaren.name} leveled up to Level ${newLvl}!`);
    console.log(`   HP: ${heroGaren.state.currentHp}/${heroGaren.state.maxHp} | AD: ${heroGaren.state.ad} | Armor: ${heroGaren.state.armor}`);
};

// Create Enemy Minion: Red Melee Minion (RED Team)
const minionMesh = new MockMesh('RedMinion_Model');
const minionBody = new MockBody('RedMinion_Phys');
minionBody.position = { x: 5, y: 0, z: 5 }; // Spawned at (5, 5)

const enemyMinion = new BaseEntity('minion_red_01', 'Red Melee Minion', {
    team: 'RED',
    entityType: 'MINION',
    mesh: minionMesh,
    body: minionBody,
    statsConfig: {
        baseHp: 480,
        baseAd: 12,
        baseArmor: 0,
        baseMoveSpeed: 325
    }
});

console.log('--- Registering Entities ---');
manager.addEntity(heroGaren);
manager.addEntity(enemyMinion);

// ==========================================
// 3. Stats & Inventory Simulation
// ==========================================
console.log('\n--- Initial Hero Stats ---');
console.log(`Name: ${heroGaren.name} (Lvl ${heroGaren.state.level})`);
console.log(`HP: ${heroGaren.state.currentHp}/${heroGaren.state.maxHp}`);
console.log(`Attack Damage (AD): ${heroGaren.state.ad}`);
console.log(`Attack Speed (AS): ${heroGaren.state.attackSpeed} attacks/sec`);
console.log(`Gold: ${heroGaren.state.gold} | XP: ${heroGaren.state.xp}`);

// Simulate Buying Item (e.g. Doran's Blade: cost 450 gold, +80 HP, +8 AD)
const doransBlade = {
    name: "Doran's Blade",
    cost: 450,
    stats: {
        hp: 80,
        ad: 8
    }
};

console.log(`\n--- Inventory Transaction ---`);
console.log(`Garen gains 500 gold...`);
heroGaren.state.addGold(500);
console.log(`Garen buys Doran's Blade...`);
const purchaseSuccess = heroGaren.state.buyItem(doransBlade);

if (purchaseSuccess) {
    console.log(`Purchase Successful! Remaining Gold: ${heroGaren.state.gold}`);
    console.log(`New Max HP: ${heroGaren.state.maxHp} (Current HP: ${heroGaren.state.currentHp})`);
    console.log(`New AD: ${heroGaren.state.ad}`);
}

// ==========================================
// 4. Spatial Query Demonstration
// ==========================================
console.log('\n--- Spatial Query ---');
console.log(`Searching for RED entities in radius 8 around Garen (at ${garenBody.position.x}, ${garenBody.position.z}):`);
const targetsInRange = manager.getEntitiesInRadius(garenBody.position, 8.0, { team: 'RED' });

targetsInRange.forEach(target => {
    console.log(`- Found: ${target.entity.name} (ID: ${target.entity.id}) at distance ${target.distance.toFixed(2)} units.`);
});

// ==========================================
// 5. Combat and Progression Simulation
// ==========================================
console.log('\n--- Combat & Death Loop ---');
console.log(`${heroGaren.name} attacks ${enemyMinion.name} dealing ${heroGaren.state.ad} Physical Damage...`);

// Garen hits Minion
const damageDealt = enemyMinion.takeDamage(heroGaren.state.ad, 'PHYSICAL', heroGaren);
console.log(`${enemyMinion.name} took ${damageDealt} damage. HP is now ${enemyMinion.state.currentHp}/${enemyMinion.state.maxHp}`);

// Fast-forward damage to kill minion
console.log(`\n${heroGaren.name} executes ${enemyMinion.name} with massive damage!`);
enemyMinion.takeDamage(500, 'PHYSICAL', heroGaren);

console.log(`Is Minion Dead? ${enemyMinion.isDead}`);
console.log(`Garen Gold after kill: ${heroGaren.state.gold} (+20 gold reward)`);
console.log(`Garen XP after kill: ${heroGaren.state.xp} (+40 xp reward)`);

// Feed Garen 250 XP to trigger Level Up
console.log(`\nGaren gains 250 extra XP...`);
heroGaren.state.addExperience(250);

// ==========================================
// 6. Physics Sync Engine Tick Simulation
// ==========================================
console.log('\n--- Physics Tick / Rendering Interpolation ---');
// Set fake movement velocity for Garen
garenBody.position = { x: 0, y: 0, z: 0 };
garenBody.velocity = { x: 10, y: 0, z: 10 }; // moving northeast

// Simulate the start of a physics frame
console.log('1. Call manager.syncPreviousStates() before stepping physics:');
manager.syncPreviousStates();
console.log(`   Cached Garen PrevPosition: (${heroGaren.prevPosition.x}, ${heroGaren.prevPosition.z})`);

// Step physical world (mock update)
garenBody.position.x += garenBody.velocity.x * (1/60);
garenBody.position.z += garenBody.velocity.z * (1/60);
console.log(`2. Step physics: Garen New Physics Position -> (${garenBody.position.x.toFixed(3)}, ${garenBody.position.z.toFixed(3)})`);

// Rendering loop runs (e.g. half way between physics updates: alpha = 0.5)
const renderAlpha = 0.5;
console.log(`3. Render Frame: call manager.interpolateAll(alpha = ${renderAlpha})`);
manager.interpolateAll(renderAlpha);
console.log(`   Visual Mesh Position: (${garenMesh.position.x.toFixed(3)}, ${garenMesh.position.z.toFixed(3)})`);

// Cleanup corpse update tick
console.log('\n--- Corpse Decay Cleanup Tick ---');
console.log(`EntityManager updates logic with dt = 4.0 seconds...`);
manager.update(4.0);
console.log(`Is Red Minion removed from Manager? ${manager.getEntity(enemyMinion.id) === undefined}`);
