import * as THREE from 'three';
import * as CANNON from 'cannon-es';

/**
 * MapGenerator
 * Dynamically builds 3D wall obstacles and stealth grass zones
 * based on a 2D grid layout.
 */
export class MapGenerator {
    /**
     * Generate a procedurally detailed cyberpunk building/house
     */
    static createCyberpunkBuilding(cellSize, h) {
        const group = new THREE.Group();
        const w = cellSize * 0.95;
        const d = cellSize * 0.95;

        // Main building material (dark matte cyber siding)
        const buildingMat = new THREE.MeshStandardMaterial({
            color: '#111827', // Obsidian dark slate
            roughness: 0.45,
            metalness: 0.75
        });

        // Building body
        const bodyGeo = new THREE.BoxGeometry(w, h, d);
        const bodyMesh = new THREE.Mesh(bodyGeo, buildingMat);
        bodyMesh.position.y = h / 2;
        bodyMesh.castShadow = true;
        bodyMesh.receiveShadow = true;
        group.add(bodyMesh);

        // Neon emissive window colors
        const neonColors = ['#ff007f', '#00f0ff', '#eab308'];
        
        // Window placement on 4 vertical faces
        const faceDirs = [
            { x: 0, z: 1, rotY: 0 },
            { x: 0, z: -1, rotY: Math.PI },
            { x: 1, z: 0, rotY: Math.PI / 2 },
            { x: -1, z: 0, rotY: -Math.PI / 2 }
        ];

        faceDirs.forEach((face) => {
            // Random window panels per side
            const windowCount = 1 + Math.floor(Math.random() * 2);
            for (let i = 0; i < windowCount; i++) {
                const winW = 0.35 + Math.random() * 0.4;
                const winH = 0.5 + Math.random() * 0.6;
                const emissiveColor = neonColors[Math.floor(Math.random() * neonColors.length)];

                const winMat = new THREE.MeshStandardMaterial({
                    color: '#030712',
                    emissive: emissiveColor,
                    emissiveIntensity: 3.0,
                    roughness: 0.1,
                    metalness: 0.2
                });

                const winGeo = new THREE.BoxGeometry(winW, winH, 0.04);
                const winMesh = new THREE.Mesh(winGeo, winMat);

                // Position relative to center
                const offsetDistance = (face.x !== 0 ? w : d) / 2 + 0.02;
                const posX = face.x * offsetDistance + (face.z !== 0 ? (Math.random() - 0.5) * (w - 0.8) : 0);
                const posZ = face.z * offsetDistance + (face.x !== 0 ? (Math.random() - 0.5) * (d - 0.8) : 0);
                const posY = 1.0 + Math.random() * (h - 2.0);

                winMesh.position.set(posX, posY, posZ);
                winMesh.rotation.y = face.rotY;
                group.add(winMesh);
            }
        });

        // Rooftop HVAC unit
        const hvacMat = new THREE.MeshStandardMaterial({ color: '#374151', roughness: 0.7, metalness: 0.5 });
        const hvacGeo = new THREE.BoxGeometry(0.5, 0.4, 0.5);
        const hvacMesh = new THREE.Mesh(hvacGeo, hvacMat);
        hvacMesh.position.set((Math.random() - 0.5) * (w * 0.4), h + 0.2, (Math.random() - 0.5) * (d * 0.4));
        hvacMesh.castShadow = true;
        hvacMesh.receiveShadow = true;
        group.add(hvacMesh);

        // Antenna with glowing red warning light
        const antGroup = new THREE.Group();
        antGroup.position.set((Math.random() - 0.5) * (w * 0.4), h, (Math.random() - 0.5) * (d * 0.4));

        const antMastGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.0, 4);
        const antMastMesh = new THREE.Mesh(antMastGeo, hvacMat);
        antMastMesh.position.y = 0.5;
        antGroup.add(antMastMesh);

        const antLightMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 4.0 });
        const antLightGeo = new THREE.SphereGeometry(0.06, 8, 8);
        const antLightMesh = new THREE.Mesh(antLightGeo, antLightMat);
        antLightMesh.position.y = 1.05;
        antGroup.add(antLightMesh);

        group.add(antGroup);

        // Neon accent line wrapping around the building
        const stripeColor = neonColors[Math.floor(Math.random() * neonColors.length)];
        const stripeMat = new THREE.MeshStandardMaterial({
            color: '#020617',
            emissive: stripeColor,
            emissiveIntensity: 2.0
        });
        const stripeGeo = new THREE.BoxGeometry(w + 0.03, 0.1, d + 0.03);
        const stripeMesh = new THREE.Mesh(stripeGeo, stripeMat);
        stripeMesh.position.y = h * 0.65;
        group.add(stripeMesh);

        return group;
    }

    /**
     * Generate the map elements
     * @param {THREE.Scene} scene - Three.js Scene
     * @param {CANNON.World} world - Cannon-es Physics World
     * @param {Array<Array<number>>} grid - 2D layout data
     * @param {number} cellSize - size of each cell in world units
     */
    static generateMap(scene, world, grid, cellSize = 3.0) {
        console.log("🗺️ [MapGenerator] Starting layout generation with Cyberpunk theme...");
        
        const rows = grid.length;
        const cols = grid[0].length;
        const halfWidth = (cols * cellSize) / 2;
        const halfHeight = (rows * cellSize) / 2;

        // Faint holographic mist base material
        const grassBaseMat = new THREE.MeshStandardMaterial({
            color: '#10b981',
            emissive: '#10b981',
            emissiveIntensity: 0.25,
            roughness: 0.5,
            metalness: 0.2,
            transparent: true,
            opacity: 0.06,
            depthWrite: false
        });

        // Glowing digital crystal blade material
        const grassBladeMat = new THREE.MeshStandardMaterial({
            color: '#34d399', // Bright emerald green
            emissive: '#059669', // Deep glowing green
            emissiveIntensity: 2.2, // Strong cyber glow
            roughness: 0.15,
            metalness: 0.85, // highly reflective metallic crystals
            transparent: true,
            opacity: 0.95
        });

        // Track created stealth zone groups
        window.stealthZones = [];

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const type = grid[r][c];
                if (type === 0) continue;

                // Center position of cell in world space
                const wx = (c * cellSize) - halfWidth + (cellSize / 2);
                const wz = (r * cellSize) - halfHeight + (cellSize / 2);

                if (type === 1) {
                    // ── DỰNG TƯỜNG (Cyberpunk Buildings) ──────────────────────────────
                    // Cyberpunk buildings vary slightly in height for a rich city landscape skyline
                    const h = 4.0 + Math.random() * 2.0;
                    
                    const buildingGroup = this.createCyberpunkBuilding(cellSize, h);
                    buildingGroup.position.set(wx, 0, wz);
                    scene.add(buildingGroup);

                    // Physics Body (rigid cylinder/box for collision)
                    const body = new CANNON.Body({
                        mass: 0, // static obstacle
                        shape: new CANNON.Box(new CANNON.Vec3((cellSize * 0.95) / 2, h / 2, (cellSize * 0.95) / 2))
                    });
                    body.position.set(wx, h / 2, wz);
                    world.addBody(body);

                } else if (type === 2) {
                    // ── BỤI CỎ (Stealth Grass Zone) ─────────────────────────────────
                    const grassHeight = 1.2;
                    const grassGroup = new THREE.Group();
                    grassGroup.position.set(wx, 0.01, wz);
                    grassGroup.name = `stealth_grass_${r}_${c}`;

                    // 1. Holographic Base Field (transparent box)
                    const baseGeo = new THREE.BoxGeometry(cellSize, grassHeight, cellSize);
                    const baseMesh = new THREE.Mesh(baseGeo, grassBaseMat);
                    baseMesh.position.y = grassHeight / 2;
                    grassGroup.add(baseMesh);

                    // 2. Holographic Edge Outline (digital wireframe look) - disabled to remove boxy grid lines
                    // const edges = new THREE.EdgesGeometry(baseGeo);
                    // const lineMat = new THREE.LineBasicMaterial({
                    //     color: '#10b981',
                    //     transparent: true,
                    //     opacity: 0.55
                    // });
                    // const lineSegments = new THREE.LineSegments(edges, lineMat);
                    // lineSegments.position.y = grassHeight / 2;
                    // grassGroup.add(lineSegments);

                    // 3. Spawning low-poly digital crystal blades (cone spikes)
                    const bladeCount = 14;
                    const bladeGeo = new THREE.ConeGeometry(0.12, grassHeight * 1.2, 5);
                    for (let i = 0; i < bladeCount; i++) {
                        const blade = new THREE.Mesh(bladeGeo, grassBladeMat);
                        // Random offset inside cell (with safety margin)
                        const ox = (Math.random() - 0.5) * (cellSize * 0.8);
                        const oz = (Math.random() - 0.5) * (cellSize * 0.8);
                        const oh = 0.65 + Math.random() * 0.7; // random scale/height
                        blade.scale.set(1, oh, 1);
                        blade.position.set(ox, (grassHeight * 1.2 * oh) / 2, oz);
                        blade.rotation.y = Math.random() * Math.PI;
                        blade.rotation.x = (Math.random() - 0.5) * 0.22; // slight tilt
                        blade.rotation.z = (Math.random() - 0.5) * 0.22;
                        grassGroup.add(blade);
                    }

                    scene.add(grassGroup);

                    // Calculate world bounding box for detection queries
                    const boundingBox = new THREE.Box3().setFromObject(grassGroup);

                    // Save stealth zone definition
                    window.stealthZones.push({
                        id: grassGroup.name,
                        mesh: grassGroup,
                        box: boundingBox,
                        center: new THREE.Vector3(wx, 0, wz),
                        size: cellSize
                    });
                }
            }
        }
        console.log(`🗺️ [MapGenerator] Procedurally spawned ${window.stealthZones.length} grass zones.`);
    }
}
