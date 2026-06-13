import * as THREE from 'three';
import System, {
    Emitter,
    Rate,
    Span,
    Position,
    Mass,
    Radius,
    Life,
    PointZone,
    SphereZone,
    BoxZone,
    LineZone,
    Alpha,
    Scale,
    Color,
    SpriteRenderer,
    BodySprite,
    RandomDrift,
    Gravity
} from 'three-nebula';

// Embedded 16x16 soft circle base64 PNG texture
const PARTICLE_TEXTURE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAYklEQVR42mP8//8/AyUYiBvIBmIVIP5fBGIyNDAwMAHxeiD+z4AMjIC4Doj/M5CBIQ9iswFmAJHegBYG9AIE0wA5YMAfBvQCRNEAAQz4z4BeggQDcoECDPjvQMwA8nIQMAA2bQ96oWzX+QAAAABJRU5ErkJggg==';

export class NebulaVFXManager {
    constructor(scene) {
        this.scene = scene;
        this.system = new System();
        
        // Initialize the SpriteRenderer
        this.renderer = new SpriteRenderer(this.scene, THREE);
        this.system.addRenderer(this.renderer);
        
        // Emitters that track moving targets (meshes/bodies)
        this.trackers = [];
    }

    clear() {
        // Stop all trackers
        for (const tracker of this.trackers) {
            try {
                this.system.removeEmitter(tracker.emitter);
                tracker.emitter.destroy();
            } catch (e) {}
        }
        this.trackers = [];

        // Remove all other emitters currently registered in the three-nebula system
        if (this.system && this.system.emitters) {
            const activeEmitters = [...this.system.emitters];
            for (const emitter of activeEmitters) {
                try {
                    this.system.removeEmitter(emitter);
                    emitter.destroy();
                } catch (e) {}
            }
        }

        // Recreate the three-nebula system and renderer
        try {
            if (this.system) this.system.destroy();
        } catch (e) {}

        this.system = new System();
        this.renderer = new SpriteRenderer(this.scene, THREE);
        this.system.addRenderer(this.renderer);
    }

    /**
     * Update loop to update the system and any tracking emitter positions
     */
    update(dt) {
        // Update tracking emitter positions
        for (let i = this.trackers.length - 1; i >= 0; i--) {
            const tracker = this.trackers[i];
            
            // Auto-populate targetId on first update to track object identity
            if (!tracker.targetId && tracker.target) {
                tracker.targetId = tracker.target.id;
            }

            // If target is dead, recycled (ID changed), or mesh invisible, clean up
            if (!tracker.target || 
                tracker.target.isDead || 
                (tracker.targetId && tracker.targetId !== tracker.target.id) ||
                (tracker.target.mesh && !tracker.target.mesh.visible)) {
                this.stopTracker(tracker, i);
                continue;
            }

            // Get target position
            let pos = new THREE.Vector3();
            if (tracker.target.body) {
                pos.copy(tracker.target.body.position);
            } else if (tracker.target.mesh) {
                pos.copy(tracker.target.mesh.position);
            } else if (tracker.target.position) {
                pos.copy(tracker.target.position);
            }

            // Apply optional offset
            if (tracker.offset) {
                pos.add(tracker.offset);
            }

            // Move the emitter
            tracker.emitter.position.set(pos.x, pos.y, pos.z);

            // Life countdown for tracker
            if (tracker.lifespan !== undefined) {
                tracker.lifespan -= dt;
                if (tracker.lifespan <= 0) {
                    this.stopTracker(tracker, i);
                }
            }
        }

        // Advance three-nebula simulation
        this.system.update(dt);
    }

    stopTracker(tracker, index) {
        tracker.emitter.stopEmit();
        // Allow remaining particles to fade out, then destroy emitter
        setTimeout(() => {
            try {
                this.system.removeEmitter(tracker.emitter);
                tracker.emitter.destroy();
            } catch (e) {
                // Ignore silent errors on removal
            }
        }, 1500);

        if (index !== undefined) {
            this.trackers.splice(index, 1);
        } else {
            const idx = this.trackers.indexOf(tracker);
            if (idx !== -1) this.trackers.splice(idx, 1);
        }
    }

    /**
     * Create a generic emitter configuration helper
     */
    _createBaseEmitter(rateCount, rateTime, lifeMin, lifeMax, radiusMin, radiusMax, colorStart, colorEnd) {
        const emitter = new Emitter();
        
        emitter.setRate(new Rate(new Span(rateCount[0] || rateCount, rateCount[1] || rateCount), new Span(rateTime)));
        
        emitter.addInitializers([
            new Mass(1),
            new Life(new Span(lifeMin, lifeMax)),
            new Radius(new Span(radiusMin, radiusMax)),
            new BodySprite(THREE, PARTICLE_TEXTURE)
        ]);

        emitter.addBehaviours([
            new Alpha(1, 0),
            new Scale(1, 0.1),
            new Color(colorStart, colorEnd)
        ]);

        return emitter;
    }

    /**
     * Garen Q: Trail behind Garen (golden spark aura)
     */
    spawnGarenQTrail(hero, duration = 3.0) {
        const emitter = this._createBaseEmitter(
            [2, 4], 0.05,
            0.4, 0.7,
            0.05, 0.15,
            '#f59e0b', '#fef08a'
        );
        
        emitter.addBehaviour(new RandomDrift(1, 1, 1));
        
        this.system.addEmitter(emitter);
        emitter.emit();

        this.trackers.push({
            emitter,
            target: hero,
            offset: new THREE.Vector3(0, 0.5, 0),
            lifespan: duration
        });
    }

    /**
     * Garen W: A shining golden shield sphere around Garen
     */
    spawnGarenWShield(hero, duration = 4.0) {
        const emitter = new Emitter();
        emitter.setRate(new Rate(new Span(6, 10), new Span(0.08)));
        
        emitter.addInitializers([
            new Mass(1),
            new Life(new Span(0.6, 1.0)),
            new Radius(new Span(0.08, 0.2)),
            new BodySprite(THREE, PARTICLE_TEXTURE),
            new Position(new SphereZone(0, 0, 0, 0.95)) // Spawn on shield surface
        ]);

        emitter.addBehaviours([
            new Alpha(0.8, 0),
            new Scale(1, 0.5),
            new Color('#fbbf24', '#fef08a')
        ]);

        this.system.addEmitter(emitter);
        emitter.emit();

        this.trackers.push({
            emitter,
            target: hero,
            offset: new THREE.Vector3(0, 0.8, 0),
            lifespan: duration
        });
    }

    /**
     * Garen E: Golden slashing cyclone spin around Garen
     */
    spawnGarenECyclone(hero, duration = 3.0) {
        const emitter = new Emitter();
        emitter.setRate(new Rate(new Span(15, 20), new Span(0.04)));
        
        emitter.addInitializers([
            new Mass(1),
            new Life(new Span(0.3, 0.5)),
            new Radius(new Span(0.12, 0.35)),
            new BodySprite(THREE, PARTICLE_TEXTURE)
        ]);

        emitter.addBehaviours([
            new Alpha(0.9, 0),
            new Scale(1, 0.2),
            new Color('#f59e0b', '#b45309')
        ]);

        // Swirling force around Garen
        emitter.addBehaviour(new RandomDrift(2, 0.1, 2));

        this.system.addEmitter(emitter);
        emitter.emit();

        // Spin emitter offset vectors dynamically
        const tracker = {
            emitter,
            target: hero,
            offset: new THREE.Vector3(0, 0.4, 0),
            lifespan: duration
        };
        this.trackers.push(tracker);
    }

    /**
     * Garen R: Demacian Justice impact golden pillar & shockwave
     */
    spawnGarenRImpact(pos) {
        // 1. Pillar of light shooting down
        const pillar = new Emitter();
        pillar.setRate(new Rate(new Span(50, 70), new Span(0.01)));
        pillar.position.set(pos.x, pos.y, pos.z);
        pillar.addInitializers([
            new Mass(1),
            new Life(new Span(0.6, 1.2)),
            new Radius(new Span(0.2, 0.6)),
            new BodySprite(THREE, PARTICLE_TEXTURE),
            new Position(new BoxZone(0, 0, 0, 0.4, 5.0, 0.4)) // Vertical box zone
        ]);
        pillar.addBehaviours([
            new Alpha(1, 0),
            new Scale(1.2, 0.1),
            new Color('#fcd34d', '#f97316'),
            new Gravity(-9.8) // fall downwards
        ]);

        this.system.addEmitter(pillar);
        pillar.emit(1); // emit once

        // 2. Shockwave expanding outwards on the floor
        const wave = new Emitter();
        wave.setRate(new Rate(new Span(60, 80), new Span(0.01)));
        wave.position.set(pos.x, pos.y + 0.1, pos.z);
        wave.addInitializers([
            new Mass(1),
            new Life(new Span(0.5, 0.9)),
            new Radius(new Span(0.1, 0.4)),
            new BodySprite(THREE, PARTICLE_TEXTURE),
            new Position(new PointZone(0, 0, 0))
        ]);
        
        // Radial velocity expansion
        const angleSpan = new Span(0, Math.PI * 2);
        const speedSpan = new Span(5.0, 12.0);
        
        wave.addBehaviours([
            new Alpha(1, 0),
            new Scale(1, 0.3),
            new Color('#f59e0b', '#ef4444')
        ]);

        this.system.addEmitter(wave);
        wave.emit(1);

        // Customize the particles velocity to explode outwards
        wave.bindEmitterEvent = true;
        wave.eventDispatcher.addEventListener('PARTICLE_CREATED', p => {
            const angle = angleSpan.getValue();
            const speed = speedSpan.getValue();
            p.velocity.set(Math.sin(angle) * speed, 0, Math.cos(angle) * speed);
        });

        // Cleanup emitters automatically
        setTimeout(() => {
            this.system.removeEmitter(pillar);
            this.system.removeEmitter(wave);
            pillar.destroy();
            wave.destroy();
        }, 2000);
    }

    /**
     * Ashe Q: Frost aura around Ashe's hands/bow
     */
    spawnAsheQFrost(hero, duration = 4.0) {
        const emitter = this._createBaseEmitter(
            [3, 6], 0.08,
            0.5, 0.8,
            0.08, 0.2,
            '#a5f3fc', '#0284c7'
        );
        emitter.addBehaviour(new RandomDrift(0.8, 0.8, 0.8));
        
        this.system.addEmitter(emitter);
        emitter.emit();

        this.trackers.push({
            emitter,
            target: hero,
            offset: new THREE.Vector3(0, 0.7, 0),
            lifespan: duration
        });
    }

    /**
     * Ashe W / R / Auto: Attach a freezing trail to a projectile
     */
    attachFrostTrail(projectile, sizeMultiplier = 1.0) {
        const emitter = this._createBaseEmitter(
            [2, 4], 0.02,
            0.3, 0.6,
            0.05 * sizeMultiplier, 0.15 * sizeMultiplier,
            '#e0f2fe', '#06b6d4'
        );
        
        this.system.addEmitter(emitter);
        emitter.emit();

        this.trackers.push({
            emitter,
            target: projectile,
            offset: new THREE.Vector3(0, 0, 0)
        });
    }

    /**
     * Ashe R Impact: Giant ice explosion
     */
    spawnAsheRImpact(pos) {
        const emitter = new Emitter();
        emitter.setRate(new Rate(new Span(70, 90), new Span(0.01)));
        emitter.position.set(pos.x, pos.y + 0.5, pos.z);
        
        emitter.addInitializers([
            new Mass(1),
            new Life(new Span(0.6, 1.2)),
            new Radius(new Span(0.15, 0.5)),
            new BodySprite(THREE, PARTICLE_TEXTURE),
            new Position(new PointZone(0, 0, 0))
        ]);

        emitter.addBehaviours([
            new Alpha(1, 0),
            new Scale(1.5, 0.2),
            new Color('#cffafe', '#0284c7')
        ]);

        const speedSpan = new Span(3, 10);
        const phiSpan = new Span(0, Math.PI * 2);
        const thetaSpan = new Span(0, Math.PI);

        this.system.addEmitter(emitter);
        emitter.emit(1);

        emitter.bindEmitterEvent = true;
        emitter.eventDispatcher.addEventListener('PARTICLE_CREATED', p => {
            const speed = speedSpan.getValue();
            const phi = phiSpan.getValue();
            const theta = thetaSpan.getValue();
            p.velocity.set(
                Math.sin(theta) * Math.cos(phi) * speed,
                Math.cos(theta) * speed * 0.4, // squashed y velocity
                Math.sin(theta) * Math.sin(phi) * speed
            );
        });

        setTimeout(() => {
            this.system.removeEmitter(emitter);
            emitter.destroy();
        }, 2000);
    }

    /**
     * Yasuo Q1/Q2: Steel Tempest forward wind slash trail
     */
    spawnYasuoQSlash(startPos, dir, length = 4.0) {
        const emitter = new Emitter();
        emitter.setRate(new Rate(new Span(25, 35), new Span(0.01)));
        emitter.position.set(startPos.x, startPos.y + 0.4, startPos.z);
        
        emitter.addInitializers([
            new Mass(1),
            new Life(new Span(0.2, 0.45)),
            new Radius(new Span(0.1, 0.35)),
            new BodySprite(THREE, PARTICLE_TEXTURE),
            new Position(new PointZone(0, 0, 0))
        ]);

        emitter.addBehaviours([
            new Alpha(0.9, 0),
            new Scale(1, 0.1),
            new Color('#cbd5e1', '#64748b')
        ]);

        this.system.addEmitter(emitter);
        emitter.emit(1);

        // Project particles along the slash line
        const speed = 12.0;
        emitter.bindEmitterEvent = true;
        emitter.eventDispatcher.addEventListener('PARTICLE_CREATED', p => {
            const spread = (Math.random() - 0.5) * 2.5;
            p.velocity.set(
                dir.x * speed + dir.z * spread,
                (Math.random() - 0.5) * 1.5,
                dir.z * speed - dir.x * spread
            );
        });

        setTimeout(() => {
            this.system.removeEmitter(emitter);
            emitter.destroy();
        }, 1000);
    }

    /**
     * Yasuo Q3 Tornado: Swirling wind projectile vortex
     */
    attachYasuoTornadoVFX(projectile) {
        const emitter = new Emitter();
        emitter.setRate(new Rate(new Span(15, 20), new Span(0.04)));
        
        emitter.addInitializers([
            new Mass(1),
            new Life(new Span(0.4, 0.8)),
            new Radius(new Span(0.12, 0.4)),
            new BodySprite(THREE, PARTICLE_TEXTURE)
        ]);

        emitter.addBehaviours([
            new Alpha(0.85, 0),
            new Scale(1.2, 0.3),
            new Color('#f1f5f9', '#94a3b8')
        ]);

        this.system.addEmitter(emitter);
        emitter.emit();

        // Tornado particles orbit and rise
        let angle = 0;
        emitter.bindEmitterEvent = true;
        emitter.eventDispatcher.addEventListener('PARTICLE_CREATED', p => {
            angle += 0.4;
            const dist = 0.25 + Math.random() * 0.4;
            // Spawn in circle offset from projectile center
            p.position.x += Math.sin(angle) * dist;
            p.position.z += Math.cos(angle) * dist;
            // Rising circular swirl velocity
            p.velocity.set(
                -Math.cos(angle) * 3.0,
                3.5 + Math.random() * 2.5,
                Math.sin(angle) * 3.0
            );
        });

        this.trackers.push({
            emitter,
            target: projectile,
            offset: new THREE.Vector3(0, 0, 0)
        });
    }

    /**
     * Yasuo W: Wind Wall standing particle barrier
     */
    spawnYasuoWindWall(startPos, dir, duration = 4.0) {
        const emitter = new Emitter();
        emitter.setRate(new Rate(new Span(22, 28), new Span(0.05)));
        emitter.position.set(startPos.x, startPos.y + 1.0, startPos.z);
        
        // Define Wall plane orthogonal to Yasuo's cast direction
        const ortho = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
        const wallWidth = 3.5;

        emitter.addInitializers([
            new Mass(1),
            new Life(new Span(0.5, 0.9)),
            new Radius(new Span(0.08, 0.25)),
            new BodySprite(THREE, PARTICLE_TEXTURE),
            // Spawn randomly along the wall plane
            new Position(new LineZone(
                -ortho.x * wallWidth / 2, -1.0, -ortho.z * wallWidth / 2,
                ortho.x * wallWidth / 2, 1.2, ortho.z * wallWidth / 2
            ))
        ]);

        emitter.addBehaviours([
            new Alpha(0.8, 0),
            new Scale(1, 0.3),
            new Color('#f8fafc', '#38bdf8'),
            new RandomDrift(0.6, 0.6, 0.6)
        ]);

        emitter.bindEmitterEvent = true;
        emitter.eventDispatcher.addEventListener('PARTICLE_CREATED', p => {
            p.velocity.set(
                (Math.random() - 0.5) * 0.4,
                3.0 + Math.random() * 3.0,
                (Math.random() - 0.5) * 0.4
            );
        });

        this.system.addEmitter(emitter);
        emitter.emit();

        setTimeout(() => {
            emitter.stopEmit();
            setTimeout(() => {
                this.system.removeEmitter(emitter);
                emitter.destroy();
            }, 1200);
        }, duration * 1000);
    }

    /**
     * Yasuo E: Swift dash wind trail
     */
    spawnYasuoDashTrail(hero, duration = 0.35) {
        const emitter = this._createBaseEmitter(
            [4, 6], 0.02,
            0.25, 0.5,
            0.06, 0.18,
            '#e2e8f0', '#0ea5e9'
        );
        
        this.system.addEmitter(emitter);
        emitter.emit();

        this.trackers.push({
            emitter,
            target: hero,
            offset: new THREE.Vector3(0, 0.5, 0),
            lifespan: duration
        });
    }

    /**
     * Yasuo R: Flurry of high speed wind slashes in mid-air
     */
    spawnYasuoRBurst(targetPos) {
        const emitter = new Emitter();
        emitter.setRate(new Rate(new Span(40, 60), new Span(0.01)));
        emitter.position.set(targetPos.x, targetPos.y + 1.2, targetPos.z);

        emitter.addInitializers([
            new Mass(1),
            new Life(new Span(0.3, 0.6)),
            new Radius(new Span(0.1, 0.35)),
            new BodySprite(THREE, PARTICLE_TEXTURE),
            new Position(new SphereZone(0, 0, 0, 1.2))
        ]);

        emitter.addBehaviours([
            new Alpha(0.9, 0),
            new Scale(1.3, 0.15),
            new Color('#f1f5f9', '#0ea5e9')
        ]);

        // Slash outwards in random streaks
        emitter.bindEmitterEvent = true;
        emitter.eventDispatcher.addEventListener('PARTICLE_CREATED', p => {
            const velocityVector = new THREE.Vector3(
                Math.random() - 0.5,
                Math.random() - 0.5,
                Math.random() - 0.5
            ).normalize().multiplyScalar(15.0);
            p.velocity.set(velocityVector.x, velocityVector.y, velocityVector.z);
        });

        this.system.addEmitter(emitter);
        emitter.emit(1);

        setTimeout(() => {
            this.system.removeEmitter(emitter);
            emitter.destroy();
        }, 1500);
    }

    /**
     * Towers: Attack plasma bolt particle trail
     */
    attachTowerShotVFX(projectile, team) {
        const colorStart = team === 'BLUE' ? '#3b82f6' : '#ef4444';
        const colorEnd = team === 'BLUE' ? '#93c5fd' : '#fca5a5';

        const emitter = this._createBaseEmitter(
            [3, 5], 0.015,
            0.4, 0.8,
            0.1, 0.28,
            colorStart, colorEnd
        );

        this.system.addEmitter(emitter);
        emitter.emit();

        this.trackers.push({
            emitter,
            target: projectile,
            offset: new THREE.Vector3(0, 0, 0)
        });
    }

    /**
     * Minions / Small Hits: Mini particle impact spark
     */
    spawnMiniImpact(pos, team = 'NEUTRAL') {
        const colorStart = team === 'BLUE' ? '#60a5fa' : (team === 'RED' ? '#f87171' : '#eab308');
        const colorEnd = '#ffffff';

        const emitter = new Emitter();
        emitter.setRate(new Rate(new Span(6, 10), new Span(0.01)));
        emitter.position.set(pos.x, pos.y + 0.3, pos.z);

        emitter.addInitializers([
            new Mass(1),
            new Life(new Span(0.2, 0.45)),
            new Radius(new Span(0.05, 0.15)),
            new BodySprite(THREE, PARTICLE_TEXTURE),
            new Position(new PointZone(0, 0, 0))
        ]);

        emitter.addBehaviours([
            new Alpha(0.9, 0),
            new Scale(1, 0.1),
            new Color(colorStart, colorEnd)
        ]);

        const speedSpan = new Span(2, 6);
        const phiSpan = new Span(0, Math.PI * 2);

        this.system.addEmitter(emitter);
        emitter.emit(1);

        emitter.bindEmitterEvent = true;
        emitter.eventDispatcher.addEventListener('PARTICLE_CREATED', p => {
            const speed = speedSpan.getValue();
            const phi = phiSpan.getValue();
            p.velocity.set(Math.sin(phi) * speed, 1.5 + Math.random() * 2, Math.cos(phi) * speed);
        });

        setTimeout(() => {
            this.system.removeEmitter(emitter);
            emitter.destroy();
        }, 800);
    }
}
