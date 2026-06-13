import * as THREE from 'three';

/**
 * InputController (Fixed)
 *
 * Right-click detection strategy:
 *  1. Cast ray against all entity meshes first.
 *     → If an entity is hit: attack command.
 *  2. Always resolve the ground point via a mathematical ray-plane
 *     intersection on y=0 (independent of what 3D meshes cover the floor).
 *     → If no entity: move command.
 *
 * This guarantees a valid ground coordinate for every visible pixel on the map
 * regardless of obstacles, trigger rings, or other geometry on top of the floor.
 */
export class InputController {
    /**
     * @param {THREE.Camera} camera
     * @param {HTMLElement} domElement
     * @param {THREE.Object3D|Array<THREE.Object3D>} ground  (kept for legacy hover tracking)
     * @param {Function} getEntityMeshesCallback
     */
    constructor(camera, domElement, ground, getEntityMeshesCallback = null) {
        this.camera         = camera;
        this.domElement     = domElement || window;
        this.ground         = ground;
        this.getEntityMeshes = getEntityMeshesCallback;

        this.raycaster = new THREE.Raycaster();
        this.mouse     = new THREE.Vector2();

        // Mathematical ground plane at y = 0
        this._groundPlane  = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        this._planeHitPoint = new THREE.Vector3();

        // Callbacks
        this.onGroundRightClick = null;
        this.onTargetRightClick = null;
        this.onGroundLeftClick  = null;
        this.onTargetLeftClick  = null;

        // Hover cursor state (for smart-cast targeting)
        this.cursorPoint    = new THREE.Vector3(0, 0, 0);
        this.cursorEntityId = null;

        this._setupListeners();
    }

    // ── Event Setup ──────────────────────────────────────────────────────────

    _setupListeners() {
        this._onContextMenuRef = (e) => e.preventDefault();
        this._onPointerMoveRef = this._onPointerMove.bind(this);
        this._onPointerDownRef = this._onPointerDown.bind(this);

        window.addEventListener('contextmenu', this._onContextMenuRef);
        window.addEventListener('pointermove', this._onPointerMoveRef);

        // Use window (not canvas) so the full-screen UI overlay div (#uiLayer)
        // doesn't swallow clicks in empty map areas.
        window.addEventListener('pointerdown', this._onPointerDownRef);
    }

    // ── Hover tracking (for smart-cast cursor position) ──────────────────────

    _onPointerMove(e) {
        if (window.ultimateCinematicActive) return;
        this._updateMouse(e);
        this.raycaster.setFromCamera(this.mouse, this.camera);

        // 1. Ground plane hit (always works)
        if (this.raycaster.ray.intersectPlane(this._groundPlane, this._planeHitPoint)) {
            this.cursorPoint.copy(this._planeHitPoint);
        }

        // 2. Entity detection on top
        const entityMeshes = this.getEntityMeshes ? this.getEntityMeshes() : [];
        if (entityMeshes.length > 0) {
            const hits = this.raycaster.intersectObjects(entityMeshes, true);
            this.cursorEntityId = this._findEntityId(hits);
        } else {
            this.cursorEntityId = null;
        }
    }

    // ── Click handling ───────────────────────────────────────────────────────

    _onPointerDown(e) {
        if (window.ultimateCinematicActive) return;
        // Ignore clicks that land on interactive UI elements (buttons, panels, etc.).
        // Allow clicks on the canvas or on transparent overlay areas.
        const tag = e.target?.tagName?.toUpperCase();
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT') return;
        // If the click target has a parent with the class of a known UI panel, skip it.
        if (e.target?.closest?.('#shopPanel.visible, #bottomHud, #heroSwitcher, .announcement')) return;

        this._updateMouse(e);
        this.raycaster.setFromCamera(this.mouse, this.camera);

        // ── Step 1: Check for entity hits ────────────────────────────────────
        const entityMeshes = this.getEntityMeshes ? this.getEntityMeshes() : [];
        let hitEntityId = null;

        if (entityMeshes.length > 0) {
            const hits = this.raycaster.intersectObjects(entityMeshes, true);
            hitEntityId = this._findEntityId(hits);
        }

        // ── Step 2: Ground point via plane math (always valid on the map) ────
        let groundPoint = null;
        if (this.raycaster.ray.intersectPlane(this._groundPlane, this._planeHitPoint)) {
            groundPoint = this._planeHitPoint.clone();
        }

        // ── Step 3: Dispatch ──────────────────────────────────────────────────
        if (e.button === 2) {
            if (hitEntityId) {
                this.onTargetRightClick?.(hitEntityId);
            } else if (groundPoint) {
                this.onGroundRightClick?.(groundPoint);
            }
        } else if (e.button === 0) {
            if (hitEntityId) {
                this.onTargetLeftClick?.(hitEntityId);
            } else if (groundPoint) {
                this.onGroundLeftClick?.(groundPoint);
            }
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    /** Walk up the scene graph to find an entityId tag on any ancestor */
    _findEntityId(intersects) {
        for (const hit of intersects) {
            let obj = hit.object;
            while (obj) {
                if (obj.userData?.entityId) return obj.userData.entityId;
                obj = obj.parent;
            }
        }
        return null;
    }

    _updateMouse(e) {
        const rect   = this.domElement.getBoundingClientRect();
        this.mouse.x =  ((e.clientX - rect.left) / rect.width)  * 2 - 1;
        this.mouse.y = -((e.clientY - rect.top)  / rect.height) * 2 + 1;
    }

    // ── Public API ────────────────────────────────────────────────────────────

    setGround(ground) { this.ground = ground; }

    destroy() {
        window.removeEventListener('contextmenu', this._onContextMenuRef);
        window.removeEventListener('pointermove', this._onPointerMoveRef);
        window.removeEventListener('pointerdown', this._onPointerDownRef);
    }
}
