/**
 * Lightweight Event Emitter (Observer Pattern)
 * Allows decoupling components by publishing and subscribing to events.
 */
export class EventEmitter {
    constructor() {
        this._events = {};
    }

    /**
     * Subscribe to an event
     * @param {string} event - Name of the event
     * @param {Function} callback - Event listener callback
     */
    on(event, callback) {
        if (!this._events[event]) {
            this._events[event] = [];
        }
        this._events[event].push(callback);
    }

    /**
     * Unsubscribe from an event
     * @param {string} event - Name of the event
     * @param {Function} callback - Callback to remove
     */
    off(event, callback) {
        if (!this._events[event]) return;
        this._events[event] = this._events[event].filter(cb => cb !== callback);
    }

    /**
     * Publish/trigger an event
     * @param {string} event - Name of the event
     * @param {*} data - Payload passed to the callback
     */
    emit(event, data) {
        if (!this._events[event]) return;
        // Make a copy of the listeners array in case a listener unsubscribes during loop
        const listeners = [...this._events[event]];
        listeners.forEach(callback => {
            try {
                callback(data);
            } catch (err) {
                console.error(`[EventEmitter] Error executing listener for event "${event}":`, err);
            }
        });
    }

    /**
     * Remove all listeners (useful for focus cleanup)
     */
    clear() {
        this._events = {};
    }
}
