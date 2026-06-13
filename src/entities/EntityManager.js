/**
 * EntityManager Class
 * Controls the lifespan, indexing, querying, and updating of all Game Entities.
 * Offers optimized structures for targeting systems, range queries, and rendering updates.
 */
import { disposeHierarchy } from '../core/utils.js';

export class EntityManager {
    constructor(scene, physicsWorld) {
        this.scene = scene;                 // Three.js Scene reference
        this.physicsWorld = physicsWorld;   // Cannon.js World reference

        // Master collection of active entities
        this.entities = new Map();

        // Team indices for O(1) team-filtering queries
        this.teams = {
            BLUE: new Set(),
            RED: new Set(),
            NEUTRAL: new Set()
        };

        // Corpse cleanup queue (keeps dead entities for a few seconds before removing)
        this.cleanupQueue = [];
    }

    /**
     * Register a new entity into the engine.
     * Integrates visual meshes and physics bodies into their respective worlds.
     */
    addEntity(entity) {
        if (this.entities.has(entity.id)) {
            console.warn(`Entity with ID ${entity.id} already exists.`);
            return false;
        }

        this.entities.set(entity.id, entity);
        entity.entityManager = this;

        // Add to team set
        if (this.teams[entity.team]) {
            this.teams[entity.team].add(entity);
        }

        // Add visual mesh to three.js scene
        if (this.scene && entity.mesh) {
            this.scene.add(entity.mesh);
        }

        // Add physics body to cannon-es world
        if (this.physicsWorld && entity.body) {
            this.physicsWorld.addBody(entity.body);
        }

        return true;
    }

    /**
     * Safely unregister and remove an entity from the simulation.
     */
    removeEntity(entityId) {
        const entity = this.entities.get(entityId);
        if (!entity) return false;

        // Remove from master list
        this.entities.delete(entityId);

        // Remove from team set
        if (this.teams[entity.team]) {
            this.teams[entity.team].delete(entity);
        }

        // Remove visual mesh from Three.js and dispose hierarchy
        if (this.scene && entity.mesh) {
            this.scene.remove(entity.mesh);
            disposeHierarchy(entity.mesh);
        }

        // Remove physics body from Cannon-es
        if (this.physicsWorld && entity.body) {
            this.physicsWorld.removeBody(entity.body);
        }

        return true;
    }

    getEntity(entityId) {
        return this.entities.get(entityId);
    }

    getEntities() {
        return Array.from(this.entities.values());
    }

    getEntitiesByTeam(teamName) {
        return this.teams[teamName] ? Array.from(this.teams[teamName]) : [];
    }

    /**
     * Get all entities within a certain radius of a point.
     * Uses flat distance computation (ignoring Y for MOBA maps if needed, or full 3D distance).
     * @param {Object} center - Coordinate {x, y, z}
     * @param {number} radius - Search range
     * @param {Object} filters - Optional query parameters: { team, excludeId, type }
     */
    getEntitiesInRadius(center, radius, filters = {}) {
        const result = [];
        const radiusSq = radius * radius;

        // Determine search pool (use team cache if filtering by team)
        let searchPool = this.entities.values();
        if (filters.team && this.teams[filters.team]) {
            searchPool = this.teams[filters.team].values();
        }

        for (const entity of searchPool) {
            if (entity.isDead && !filters.includeDead) continue;
            if (filters.excludeId && entity.id === filters.excludeId) continue;
            if (filters.type && entity.entityType !== filters.type) continue;

            const pos = entity.body ? entity.body.position : (entity.mesh ? entity.mesh.position : null);
            if (!pos) continue;

            // Compute distance squared (faster: avoids square root)
            const dx = pos.x - center.x;
            const dz = pos.z - center.z;
            const distSq = dx * dx + dz * dz; // Flat 2D ground distance for MOBA

            if (distSq <= radiusSq) {
                result.push({
                    entity,
                    distance: Math.sqrt(distSq)
                });
            }
        }

        // Sort by closest first
        return result.sort((a, b) => a.distance - b.distance);
    }

    /**
     * Called at the start of a physics frame update.
     * Caches current positions before physics steps run.
     */
    syncPreviousStates() {
        for (const entity of this.entities.values()) {
            if (!entity.isDead) {
                entity.syncPreviousState();
            }
        }
    }

    /**
     * Runs renderer interpolation.
     * @param {number} alpha - Lerp interpolation progress [0, 1]
     */
    interpolateAll(alpha) {
        for (const entity of this.entities.values()) {
            entity.interpolateVisuals(alpha);
        }
    }

    /**
     * Updates logic components of active entities and manages corpse decay lifecycles.
     * @param {number} dt - Game Delta Time in seconds
     */
    update(dt) {
        // 1. Update entities
        for (const entity of this.entities.values()) {
            entity.update(dt);

            // Handle transition to death state (schedule removal)
            if (entity.isDead && !this.cleanupQueue.some(item => item.entityId === entity.id)) {
                this.cleanupQueue.push({
                    entityId: entity.id,
                    decayTimeRemaining: entity.entityType === 'HERO' ? 8.0 : 3.0 // Respawn/decay durations
                });
            }
        }

        // 2. Handle corpse cleaning (minion corpses disintegrate, heroes wait for respawn/recycling)
        for (let i = this.cleanupQueue.length - 1; i >= 0; i--) {
            const corpse = this.cleanupQueue[i];
            corpse.decayTimeRemaining -= dt;

            if (corpse.decayTimeRemaining <= 0) {
                const entity = this.getEntity(corpse.entityId);
                // If it's a minion or monster, wipe it out of the world
                if (entity && entity.entityType !== 'HERO') {
                    this.removeEntity(corpse.entityId);
                }
                this.cleanupQueue.splice(i, 1);
            }
        }
    }

    /**
     * Fully purge all entities for scene transitions.
     */
    clearAll() {
        const ids = Array.from(this.entities.keys());
        for (const id of ids) {
            this.removeEntity(id);
        }
        this.cleanupQueue = [];
    }
}
