import { Hero } from './src/entities/Hero.js';
import { CameraFollow } from './src/core/CameraFollow.js';
import { EntityManager } from './src/entities/EntityManager.js';

// ==========================================
// 1. Mocking Libraries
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
    lerp(v, t) {
        this.x = this.x + (v.x - this.x) * t;
        this.y = this.y + (v.y - this.y) * t;
        this.z = this.z + (v.z - this.z) * t;
        return this;
    }
}

class MockCamera {
    constructor() {
        this.position = new MockVector3(0, 0, 0);
    }
    lookAt(target) {
        // Mock print camera heading
    }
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

class MockPathfinding {
    getGroup(zone, pos) {
        return 0;
    }
    findPath(start, end, zone, group) {
        console.log(`   [MockNavMesh] Raycasting path: searching path from (${start.x.toFixed(1)}, ${start.z.toFixed(1)}) to (${end.x.toFixed(1)}, ${end.z.toFixed(1)})`);
        // Simulates 2 intermediate waypoints to avoid a direct line obstacle
        return [
            new MockVector3(start.x + (end.x - start.x) * 0.4, 0, start.z + (end.z - start.z) * 0.2), // corner 1
            new MockVector3(start.x + (end.x - start.x) * 0.7, 0, start.z + (end.z - start.z) * 0.6), // corner 2
            new MockVector3(end.x, 0, end.z)                                                         // final destination
        ];
    }
}

// Mocking THREE global space for InputController imports
global.THREE = {
    Raycaster: class {},
    Vector2: class {},
    Vector3: MockVector3
};

// ==========================================
// 2. Setup
// ==========================================
console.log('=== MOBA GAMEPLAY CORE SIMULATION ===\n');

const camera = new MockCamera();
const garenMesh = new MockMesh('Garen_Mesh');
const garenBody = new MockBody('Garen_Physics');
garenBody.position.set(0, 0, 0);

const heroGaren = new Hero('hero_garen', 'Garen', {
    team: 'BLUE',
    mesh: garenMesh,
    body: garenBody,
    statsConfig: { baseMoveSpeed: 340 }, // 3.4 units per second
    navmeshZone: 'summoners_rift'
});

const manager = new EntityManager(null, null);
manager.addEntity(heroGaren);

const cameraFollow = new CameraFollow(camera, heroGaren, {
    offset: new MockVector3(0, 12, 8),
    lerpFactor: 0.2
});

const pathfinder = new MockPathfinding();

// Snaps camera immediately to player
cameraFollow.snapToTarget();
console.log(`Initial Setup:`);
console.log(`- Hero position: (${garenBody.position.x}, ${garenBody.position.z})`);
console.log(`- Camera position: (${camera.position.x}, ${camera.position.y}, ${camera.position.z})`);
console.log(`- Hero ActionState: ${heroGaren.actionState}`);

// ==========================================
// 3. User Click-to-Move simulation
// ==========================================
const clickPosition = new MockVector3(10, 0, 10);
console.log(`\n[InputController] Simulated player RIGHT-CLICK on ground plane at (${clickPosition.x}, ${clickPosition.z})`);

console.log(`Executing Pathfinding routing...`);
heroGaren.moveTo(clickPosition, pathfinder);

console.log(`- Path computed waypoints count: ${heroGaren.navPath.length}`);
heroGaren.navPath.forEach((pt, idx) => {
    console.log(`   Waypoint [${idx}]: (${pt.x.toFixed(1)}, ${pt.z.toFixed(1)})`);
});
console.log(`- Hero ActionState: ${heroGaren.actionState}`);

// ==========================================
// 4. Update loops simulation
// ==========================================
console.log('\n--- Simulating 3 Game Loops (Updates & Interpolations) ---');

const fixedTimeStep = 1 / 60; // 0.0167 seconds
let timeAccumulator = 0.025; // 25ms elapsed (renders are between physics ticks)

// Step 1: Pre-physics sync
console.log('\n--- Frame Loop Tick ---');
manager.syncPreviousStates();

// Step 2: Physics step (Hero updates direction and velocity, physics updates position)
// Delta update
heroGaren.update(fixedTimeStep);
console.log(`- Physics velocity applied: (${garenBody.velocity.x.toFixed(2)}, ${garenBody.velocity.z.toFixed(2)})`);

// Physics integration
garenBody.position.x += garenBody.velocity.x * fixedTimeStep;
garenBody.position.z += garenBody.velocity.z * fixedTimeStep;
console.log(`- New physics body coordinates: (${garenBody.position.x.toFixed(2)}, ${garenBody.position.z.toFixed(2)})`);

// Extracted body angle from simulated quaternion
const angleRad = Math.atan2(garenBody.quaternion.y, garenBody.quaternion.w) * 2;
console.log(`- Hero Orientation Angle: ${(angleRad * 180 / Math.PI).toFixed(1)} degrees`);

// Step 3: Render Interpolation
const alpha = timeAccumulator / fixedTimeStep; // ~1.5 (greater than 1 means we interpolate towards current physics state)
manager.interpolateAll(Math.min(1.0, alpha));
console.log(`- Visual mesh interpolated position: (${garenMesh.position.x.toFixed(2)}, ${garenMesh.position.z.toFixed(2)})`);

// Step 4: Camera Tracking
cameraFollow.update(fixedTimeStep);
console.log(`- Camera tracked position: (${camera.position.x.toFixed(2)}, ${camera.position.y.toFixed(2)}, ${camera.position.z.toFixed(2)})`);
