import * as THREE from 'three';

/**
 * InstancedVFXManager
 * Highly optimized particle effect system utilizing THREE.InstancedMesh
 * for GPU-accelerated rendering of fire, lightning, and explosion bursts.
 */
export class InstancedVFXManager {
    constructor(scene) {
        this.scene = scene;
        this.particleTypes = {
            fire: {
                maxCount: 400,
                geometry: new THREE.BoxGeometry(0.12, 0.12, 0.12),
                material: new THREE.MeshBasicMaterial({
                    color: '#ff5500',
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                }),
                colorBase: new THREE.Color('#ff3300'),
                colorAlt: new THREE.Color('#ffaa00'),
                gravity: -1.5,
                drag: 0.95
            },
            lightning: {
                maxCount: 300,
                geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4),
                material: new THREE.MeshBasicMaterial({
                    color: '#00ffff',
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                }),
                colorBase: new THREE.Color('#00eeff'),
                colorAlt: new THREE.Color('#ffffff'),
                gravity: 0.0,
                drag: 0.98
            },
            explosion: {
                maxCount: 500,
                geometry: new THREE.BoxGeometry(0.18, 0.18, 0.18),
                material: new THREE.MeshStandardMaterial({
                    color: '#ffcc00',
                    emissive: '#ff3300',
                    emissiveIntensity: 2.0,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                }),
                colorBase: new THREE.Color('#ffcc00'),
                colorAlt: new THREE.Color('#ffffff'),
                gravity: -3.0,
                drag: 0.9
            }
        };

        this.pools = {};
        this.particles = [];

        this._initPools();
    }

    _initPools() {
        for (const [key, config] of Object.entries(this.particleTypes)) {
            // Create InstancedMesh
            const instMesh = new THREE.InstancedMesh(config.geometry, config.material, config.maxCount);
            instMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            if (instMesh.instanceColor) instMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
            
            instMesh.castShadow = false;
            instMesh.receiveShadow = false;
            
            // Initialize all matrices to hidden (scale 0 at infinity)
            const dummy = new THREE.Object3D();
            dummy.position.set(0, -9999, 0);
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            for (let i = 0; i < config.maxCount; i++) {
                instMesh.setMatrixAt(i, dummy.matrix);
                instMesh.setColorAt(i, config.colorBase);
            }
            instMesh.instanceMatrix.needsUpdate = true;
            if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;

            this.scene.add(instMesh);

            this.pools[key] = {
                mesh: instMesh,
                config: config,
                nextIndex: 0,
                activeCount: 0
            };
        }
    }

    clear() {
        this.particles = [];
        const dummy = new THREE.Object3D();
        dummy.position.set(0, -9999, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        
        for (const pool of Object.values(this.pools)) {
            for (let i = 0; i < pool.config.maxCount; i++) {
                pool.mesh.setMatrixAt(i, dummy.matrix);
            }
            pool.mesh.instanceMatrix.needsUpdate = true;
            pool.nextIndex = 0;
            pool.activeCount = 0;
        }
    }

    /**
     * Spawn a particle burst at a position
     */
    spawnBurst(x, y, z, count = 30, type = 'fire') {
        const pool = this.pools[type];
        if (!pool) {
            console.warn(`[VFXManager] Unknown particle type: ${type}`);
            return;
        }

        const config = pool.config;
        const instMesh = pool.mesh;

        for (let i = 0; i < count; i++) {
            const index = pool.nextIndex;
            pool.nextIndex = (pool.nextIndex + 1) % config.maxCount;

            // Define random direction and speed
            const velocity = new THREE.Vector3();
            if (type === 'fire') {
                // Rise and spread out
                const angle = Math.random() * Math.PI * 2;
                const r = 0.5 + Math.random() * 2.5;
                velocity.set(Math.cos(angle) * r, 2.0 + Math.random() * 3.5, Math.sin(angle) * r);
            } else if (type === 'lightning') {
                // Fast sparks, zigzag outward
                const angle = Math.random() * Math.PI * 2;
                const r = 4.0 + Math.random() * 6.0;
                velocity.set(Math.cos(angle) * r, -1.0 + Math.random() * 5.0, Math.sin(angle) * r);
            } else { // explosion
                // Spherical burst
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(Math.random() * 2.0 - 1.0);
                const speed = 3.0 + Math.random() * 6.0;
                velocity.set(
                    Math.sin(phi) * Math.cos(theta) * speed,
                    Math.sin(phi) * Math.sin(theta) * speed + 1.0, // slight upward boost
                    Math.cos(phi) * speed
                );
            }

            // Colors
            const color = new THREE.Color().copy(config.colorBase).lerp(config.colorAlt, Math.random());

            // Particle data
            const particle = {
                type: type,
                poolIndex: index,
                position: new THREE.Vector3(x, y, z),
                velocity: velocity,
                color: color,
                age: 0,
                maxAge: 0.4 + Math.random() * 0.5, // 0.4s to 0.9s lifespan
                scale: 0.8 + Math.random() * 0.7
            };

            // Set matrix and color immediately
            const dummy = new THREE.Object3D();
            dummy.position.copy(particle.position);
            dummy.scale.set(particle.scale, particle.scale, particle.scale);
            if (type === 'lightning') {
                // Align cylinder with velocity direction
                const alignDir = velocity.clone().normalize();
                const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), alignDir);
                dummy.quaternion.copy(quaternion);
            }
            dummy.updateMatrix();

            instMesh.setMatrixAt(index, dummy.matrix);
            instMesh.setColorAt(index, color);

            // Find if this instance was already tracked in our list and overwrite it
            const existingIdx = this.particles.findIndex(p => p.type === type && p.poolIndex === index);
            if (existingIdx !== -1) {
                this.particles[existingIdx] = particle;
            } else {
                this.particles.push(particle);
            }
        }

        instMesh.instanceMatrix.needsUpdate = true;
        if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
    }

    /**
     * Tick and update particle matrices
     */
    update(dt) {
        if (this.particles.length === 0) return;

        // Group dirty pools to update their GPU buffers once at the end
        const dirtyPools = new Set();
        const dummy = new THREE.Object3D();

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            const pool = this.pools[p.type];
            const config = pool.config;
            const instMesh = pool.mesh;

            p.age += dt;

            if (p.age >= p.maxAge) {
                // Hide expired particle
                dummy.position.set(0, -9999, 0);
                dummy.scale.set(0, 0, 0);
                dummy.updateMatrix();
                instMesh.setMatrixAt(p.poolIndex, dummy.matrix);
                
                dirtyPools.add(p.type);
                this.particles.splice(i, 1);
                continue;
            }

            // Physics step
            p.velocity.y += config.gravity * dt;
            p.velocity.multiplyScalar(Math.pow(config.drag, dt * 60)); // Frame-rate independent drag
            p.position.addScaledVector(p.velocity, dt);

            // Scale down as it gets older
            const lifeProgress = p.age / p.maxAge;
            const currentScale = p.scale * (1.0 - lifeProgress);

            dummy.position.copy(p.position);
            dummy.scale.set(currentScale, currentScale, currentScale);
            if (p.type === 'lightning') {
                const alignDir = p.velocity.clone().normalize();
                const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), alignDir);
                dummy.quaternion.copy(quaternion);
            }
            dummy.updateMatrix();

            instMesh.setMatrixAt(p.poolIndex, dummy.matrix);

            // Fade colors if needed (for shader or basic material support)
            // Three.js InstancedMesh color doesn't support alpha, so we just dim the color
            const dimmedColor = p.color.clone().multiplyScalar(1.0 - lifeProgress);
            instMesh.setColorAt(p.poolIndex, dimmedColor);

            dirtyPools.add(p.type);
        }

        // Upload new buffers to GPU
        for (const type of dirtyPools) {
            const pool = this.pools[type];
            pool.mesh.instanceMatrix.needsUpdate = true;
            if (pool.mesh.instanceColor) pool.mesh.instanceColor.needsUpdate = true;
        }
    }
}
