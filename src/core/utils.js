import * as THREE from 'three';

/**
 * Calculate the horizontal distance between two points in 3D space.
 */
export function getDistance2D(posA, posB) {
    const dx = posB.x - posA.x;
    const dz = posB.z - posA.z;
    return Math.sqrt(dx * dx + dz * dz);
}

/**
 * Linearly interpolate between two angles, handling wrapping correctly.
 */
export function lerpAngle(current, target, step) {
    let difference = target - current;
    while (difference < -Math.PI) difference += Math.PI * 2;
    while (difference > Math.PI) difference -= Math.PI * 2;
    return current + difference * Math.min(1.0, step);
}

/**
 * Get a random integer within a range.
 */
export function randomRangeInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Recursively disposes geometries and materials of a Three.js object hierarchy.
 */
export function disposeHierarchy(obj) {
    if (!obj) return;

    if (obj.geometry) {
        obj.geometry.dispose();
    }

    if (obj.material) {
        if (Array.isArray(obj.material)) {
            for (const mat of obj.material) {
                mat.dispose();
            }
        } else {
            obj.material.dispose();
        }
    }

    if (obj.children) {
        for (let i = obj.children.length - 1; i >= 0; i--) {
            disposeHierarchy(obj.children[i]);
        }
    }
}

