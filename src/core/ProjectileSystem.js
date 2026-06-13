import * as THREE from 'three';
import { ObjectPool } from './ObjectPool.js';
import { disposeHierarchy } from './utils.js';

export class Projectile {
    constructor() {
        this.id = '';
        this.mesh = null;
        this.owner = null;
        this.dir = new THREE.Vector3();
        this.speed = 10;
        this.maxRange = 15;
        this.distanceTraveled = 0;
        this.team = 'NEUTRAL';
        this.damage = 40;
        this.radius = 0.25;
        this.onHit = null;
        this.isDead = false;
    }

    /**
     * Re-initialise/reset properties on pool acquire.
     */
    reset(config) {
        this.id = Math.random().toString(36).substring(2, 9);
        this.mesh = config.mesh;
        this.owner = config.owner;
        this.dir.copy(config.dir).normalize();
        this.speed = config.speed || 10;
        this.maxRange = config.maxRange || 15;
        this.distanceTraveled = 0;
        this.team = config.team || 'NEUTRAL';
        this.damage = config.damage || 40;
        this.radius = config.radius || 0.25;
        this.onHit = config.onHit || null;
        this.isDead = false;

        this.mesh.position.copy(config.startPos);
        this.mesh.visible = true;

        // Orient projectile along direction (Y-axis)
        const angle = Math.atan2(this.dir.x, this.dir.z);
        this.mesh.rotation.y = angle;
    }

    update(dt, entities) {
        if (this.isDead) return;

        const step = this.speed * dt;
        this.mesh.position.addScaledVector(this.dir, step);
        this.distanceTraveled += step;

        if (this.distanceTraveled >= this.maxRange) {
            this.destroy();
            return;
        }

        // Collision check
        for (const entity of entities) {
            if (entity.isDead || entity.team === this.team) continue;

            const entityPos = entity.body ? entity.body.position : entity.mesh.position;
            const projPos = this.mesh.position;
            const dx = entityPos.x - projPos.x;
            const dz = entityPos.z - projPos.z;
            const dist = Math.sqrt(dx * dx + dz * dz);

            const hitThreshold = this.radius + (entity.entityRadius || 0.4);
            if (dist <= hitThreshold) {
                if (this.onHit) {
                    this.onHit(entity);
                } else {
                    entity.takeDamage(this.damage, 'PHYSICAL', this.owner);
                }
                this.destroy();
                break;
            }
        }
    }

    destroy() {
        this.isDead = true;
        if (this.mesh) {
            this.mesh.visible = false;
        }
    }
}

export class ProjectileSystem {
    constructor(scene) {
        this.scene = scene;

        // Create the object pool for Projectiles
        this.pool = new ObjectPool(
            () => new Projectile(),
            (proj, config) => {
                proj.reset(config);
                // Ensure the mesh is in the scene
                this.scene.add(proj.mesh);
            },
            15 // Pre-allocated projectiles
        );

        this.projectiles = new Map();
    }

    spawn(config) {
        const proj = this.pool.acquire(config);
        this.projectiles.set(proj.id, proj);
        return proj;
    }

    update(dt, entities) {
        for (const [id, proj] of this.projectiles.entries()) {
            proj.update(dt, entities);
            if (proj.isDead) {
                // Return to pool and dispose of the mesh to prevent memory leaks
                this.scene.remove(proj.mesh);
                disposeHierarchy(proj.mesh);
                this.pool.release(proj);
                this.projectiles.delete(id);
            }
        }
    }

    clear() {
        for (const proj of this.projectiles.values()) {
            this.scene.remove(proj.mesh);
            disposeHierarchy(proj.mesh);
        }
        this.projectiles.clear();
    }
}
