import { Hero } from './src/entities/Hero.js';
import { Minion } from './src/entities/Minion.js';
import { EntityManager } from './src/entities/EntityManager.js';

// ==========================================
// 1. Mock setup
// ==========================================
class MockVector3 {
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
    add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
}

class MockMesh {
    constructor(name) {
        this.name = name;
        this.position = new MockVector3(0, 0, 0);
        this.quaternion = { x: 0, y: 0, z: 0, w: 1 };
    }
}

class MockBody {
    constructor(id) {
        this.id = id;
        this.position = new MockVector3(0, 0, 0);
        this.quaternion = { x: 0, y: 0, z: 0, w: 1 };
        this.velocity = new MockVector3(0, 0, 0);
    }
}

// ==========================================
// 2. Initialize Game Entities
// ==========================================
console.log('=== MOBA COMBAT ENGINE SIMULATION ===\n');

const manager = new EntityManager(null, null);

// Spawn Hero: Garen
const garenMesh = new MockMesh('Garen_Mesh');
const garenBody = new MockBody('Garen_Phys');
garenBody.position.set(0, 0, 0);

const heroGaren = new Hero('hero_garen', 'Garen', {
    team: 'BLUE',
    mesh: garenMesh,
    body: garenBody,
    statsConfig: {
        baseHp: 620,
        baseAd: 74,        // High attack damage
        baseAttackSpeed: 0.65
    },
    entityRadius: 0.5,
    attackRange: 1.25      // Melee range
});

// Spawn Minion: Red Melee Minion
const minionMesh = new MockMesh('RedMinion_Mesh');
const minionBody = new MockBody('RedMinion_Phys');
minionBody.position.set(2.5, 0, 2.5); // Spawned close by: distance = sqrt(6.25 + 6.25) = 3.53 units

const enemyMinion = new Minion('minion_red_01', 'Red Melee Creep', {
    team: 'RED',
    mesh: minionMesh,
    body: minionBody,
    statsConfig: {
        baseHp: 150,       // Low HP for fast demo
        baseAd: 18,
        baseArmor: 25,     // 25 Armor reduces physical damage by 20%
        baseAttackSpeed: 0.60
    },
    entityRadius: 0.4,
    attackRange: 1.0
});

manager.addEntity(heroGaren);
manager.addEntity(enemyMinion);

console.log(`Initial Positions:`);
console.log(`- ${heroGaren.name} (HP: ${heroGaren.state.currentHp}/${heroGaren.state.maxHp}) at (${garenBody.position.x}, ${garenBody.position.z})`);
console.log(`- ${enemyMinion.name} (HP: ${enemyMinion.state.currentHp}/${enemyMinion.state.maxHp}) at (${minionBody.position.x}, ${minionBody.position.z})`);

// Calculate distance
const dx = minionBody.position.x - garenBody.position.x;
const dz = minionBody.position.z - garenBody.position.z;
const initialDist = Math.sqrt(dx*dx + dz*dz);
console.log(`- Calculated Center-to-Center Distance: ${initialDist.toFixed(2)} units`);

const attackThreshold = heroGaren.attackRange + heroGaren.entityRadius + enemyMinion.entityRadius;
console.log(`- Required Edge-to-Edge Range threshold: ${attackThreshold.toFixed(2)} units`);
console.log(`  (AttackRange: ${heroGaren.attackRange} + AttackerRadius: ${heroGaren.entityRadius} + TargetRadius: ${enemyMinion.entityRadius})\n`);

// ==========================================
// 3. Trigger Attack Command
// ==========================================
console.log(`[InputController] Player right-clicks ${enemyMinion.name} (Attack Command issued)`);
heroGaren.handleAttackCommand(enemyMinion);
console.log(`- Garen State: ${heroGaren.stateMachine.currentStateName}`);

// ==========================================
// 4. Combat Exchange Simulation Loop
// ==========================================
const dt = 0.5; // Tick step every 0.5 seconds
let timeElapsed = 0;

console.log('\n--- Commencing Fight Loop ---');
for (let step = 1; step <= 8; step++) {
    timeElapsed += dt;
    console.log(`\n[Time: ${timeElapsed.toFixed(1)}s]`);

    // Garen pre-physics state caching
    manager.syncPreviousStates();

    // Minion AI evaluation
    enemyMinion.executeAI(manager);

    // Update entity logics
    manager.update(dt);

    // Simple physical step: update coordinates based on velocity
    if (heroGaren.body.velocity.x !== 0 || heroGaren.body.velocity.z !== 0) {
        garenBody.position.x += heroGaren.body.velocity.x * dt;
        garenBody.position.z += heroGaren.body.velocity.z * dt;
        console.log(`  * Garen moves to (${garenBody.position.x.toFixed(2)}, ${garenBody.position.z.toFixed(2)})`);
    }

    if (enemyMinion.body.velocity.x !== 0 || enemyMinion.body.velocity.z !== 0) {
        minionBody.position.x += enemyMinion.body.velocity.x * dt;
        minionBody.position.z += enemyMinion.body.velocity.z * dt;
        console.log(`  * Minion moves to (${minionBody.position.x.toFixed(2)}, ${minionBody.position.z.toFixed(2)})`);
    }

    console.log(`  * Garen State: ${heroGaren.stateMachine.currentStateName} (HP: ${heroGaren.state.currentHp}/${heroGaren.state.maxHp})`);
    console.log(`  * Minion HP: ${enemyMinion.state.currentHp}/${enemyMinion.state.maxHp} | Minion Target: ${enemyMinion.aggroTarget ? enemyMinion.aggroTarget.name : 'None'}`);

    if (enemyMinion.isDead) {
        console.log(`\n💀 ${enemyMinion.name} has been slain!`);
        break;
    }
}

// Corpse decay tick
console.log(`\n--- Cleaning Up Corpses ---`);
manager.update(4.0); // 4 seconds later
console.log(`Is Dead Minion removed? ${manager.getEntity(enemyMinion.id) === undefined}`);
console.log(`Garen ending Gold: ${heroGaren.state.gold}`);
console.log(`Garen ending XP: ${heroGaren.state.xp}`);
