import * as THREE from 'three';

/**
 * MOBACamera
 *
 * Fixed-angle isometric camera system with:
 *  - Fixed pitch/distance (true MOBA perspective — no free orbit)
 *  - Edge panning: move mouse within `edgeSize` px of screen boundary to scroll
 *  - Space-lock: hold Space to auto-follow the controlled hero
 *  - Smooth lerped pan and focus transitions
 *
 * Usage:
 *   const cam = new CameraFollow(camera, hero, { renderer })
 *   cam.setTarget(newHero)         // switch followed hero
 *   cam.update(dt)                 // call every render frame
 */
export class CameraFollow {
    constructor(camera, target, config = {}) {
        this.camera   = camera;
        this.target   = target;   // current hero entity

        // ── Fixed isometric offset from the look-at point ────────────────────
        // This defines the camera angle. Never changes.
        this.offset = config.offset ?? new THREE.Vector3(0, 22, 15);

        // ── Pan limits (world units) ─────────────────────────────────────────
        this.mapMin = config.mapMin ?? new THREE.Vector2(-38, -38);
        this.mapMax = config.mapMax ?? new THREE.Vector2( 38,  38);

        // ── Edge pan settings ────────────────────────────────────────────────
        this.edgeSize      = config.edgeSize      ?? 60;    // px from screen edge
        this.edgePanSpeed  = config.edgePanSpeed  ?? 28;    // world units/sec
        this.renderer      = config.renderer;               // needed for viewport size

        // ── Focus / lerp ─────────────────────────────────────────────────────
        this.lerpFactor    = config.lerpFactor    ?? 0.12;
        this.focusLerp     = config.focusLerp     ?? 0.18;  // tighter when locked

        // ── Internal state ───────────────────────────────────────────────────
        // The "look-at anchor" in world space. Camera = anchor + offset.
        this._anchor    = new THREE.Vector3();
        this._lookAt    = new THREE.Vector3();
        this._spaceLock = false;           // true while Space is held

        // ── Camera Shake State ───────────────────────────────────────────────
        this.shakeIntensity = 0;
        this.shakeDuration = 0;
        this.shakeTimer = 0;
        this.shakeOffset = new THREE.Vector3();

        // Current normalised mouse position (range -1..+1 not used; raw px used)
        this._mouseX    = window.innerWidth  / 2;
        this._mouseY    = window.innerHeight / 2;

        this._bindEvents();
    }

    // ── Public API ───────────────────────────────────────────────────────────

    setTarget(entity) {
        this.target = entity;
    }

    /** Trigger a screen shake with specified intensity (world units) and duration (seconds) */
    shake(intensity = 0.5, duration = 0.4) {
        this.shakeIntensity = intensity;
        this.shakeDuration = duration;
        this.shakeTimer = duration;
    }

    /** Instantly snap to hero — call once after construction */
    snapToTarget() {
        if (!this.target?.mesh) return;
        const p = this.target.mesh.position;
        this._anchor.set(p.x, 0, p.z);
        this._applyAnchor();
    }

    /**
     * Call every render frame (NOT inside the fixed-step loop).
     * @param {number} dt seconds
     */
    update(dt) {
        if (this._spaceLock && this.target?.mesh) {
            // ── Space held: lock onto hero instantly (League of Legends style) ──
            const hp = this.target.mesh.position;
            this._anchor.x = hp.x;
            this._anchor.z = hp.z;
        } else {
            // ── Free pan via edge scrolling ────────────────────────────────
            this._applyEdgePan(dt);
        }

        // Update camera shake
        if (this.shakeTimer > 0) {
            this.shakeTimer -= dt;
            const currentIntensity = this.shakeIntensity * (this.shakeTimer / this.shakeDuration);
            this.shakeOffset.set(
                (Math.random() - 0.5) * 2 * currentIntensity,
                (Math.random() - 0.5) * 2 * currentIntensity,
                (Math.random() - 0.5) * 2 * currentIntensity
            );
        } else {
            this.shakeOffset.set(0, 0, 0);
        }

        // Clamp to map bounds
        this._anchor.x = Math.max(this.mapMin.x, Math.min(this.mapMax.x, this._anchor.x));
        this._anchor.z = Math.max(this.mapMin.y, Math.min(this.mapMax.y, this._anchor.z));

        // Move camera
        this._applyAnchor();
    }

    // ── Private ──────────────────────────────────────────────────────────────

    _applyAnchor() {
        const desired = new THREE.Vector3(
            this._anchor.x + this.offset.x,
            this._anchor.y + this.offset.y,
            this._anchor.z + this.offset.z,
        );
        // Position camera instantly without spongy lerping
        this.camera.position.copy(desired);

        this._lookAt.set(this._anchor.x, 0, this._anchor.z);
        this.camera.lookAt(this._lookAt);

        // Apply shake offset
        if (this.shakeTimer > 0) {
            this.camera.position.add(this.shakeOffset);
        }
    }

    _applyEdgePan(dt) {
        const W    = window.innerWidth;
        const H    = window.innerHeight;
        const mx   = this._mouseX;
        const my   = this._mouseY;
        const edge = this.edgeSize;
        const spd  = this.edgePanSpeed * dt;

        // Compute pan direction from camera's current XZ facing
        // In a fixed-angle MOBA: "up" on screen = -Z world, "right" = +X world
        let panX = 0, panZ = 0;
        if (mx <= edge)          panX -= spd;
        if (mx >= W - edge)      panX += spd;
        if (my <= edge)          panZ -= spd;
        if (my >= H - edge)      panZ += spd;

        // Normalise diagonal speed
        if (panX !== 0 && panZ !== 0) {
            panX *= 0.707;
            panZ *= 0.707;
        }

        this._anchor.x += panX;
        this._anchor.z += panZ;
    }

    _bindEvents() {
        // Track raw mouse position for edge pan
        window.addEventListener('mousemove', (e) => {
            this._mouseX = e.clientX;
            this._mouseY = e.clientY;
        }, { passive: true });

        // Space: focus lock toggle
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                this._spaceLock = true;
                // Immediately snap lerp factor to tight
            }
        });

        window.addEventListener('keyup', (e) => {
            if (e.code === 'Space') {
                this._spaceLock = false;
            }
        });
    }
}
