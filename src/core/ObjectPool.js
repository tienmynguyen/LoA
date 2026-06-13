/**
 * General-purpose Object Pool class.
 * Helps prevent garbage collection spikes by recycling inactive objects.
 */
export class ObjectPool {
    /**
     * @param {Function} createFn - Factory function returning a new object instance.
     * @param {Function} resetFn - Setup function running when an object is acquired.
     * @param {number} initialSize - Number of instances pre-allocated on initialization.
     */
    constructor(createFn, resetFn, initialSize = 10) {
        this.createFn = createFn;
        this.resetFn = resetFn;
        this.inactive = [];
        this.active = new Set();

        for (let i = 0; i < initialSize; i++) {
            this.inactive.push(this.createFn());
        }
    }

    /**
     * Retrieve an object from the pool, creating a new one if all are in use.
     */
    acquire(...args) {
        let obj = this.inactive.pop();
        if (!obj) {
            obj = this.createFn();
        }
        this.resetFn(obj, ...args);
        this.active.add(obj);
        return obj;
    }

    /**
     * Return an object to the pool, marking it ready for recycling.
     */
    release(obj) {
        if (this.active.delete(obj)) {
            this.inactive.push(obj);
        }
    }

    /**
     * Release all active items.
     */
    releaseAll() {
        for (const obj of this.active) {
            this.release(obj);
        }
    }
}
