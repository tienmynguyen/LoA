/**
 * State Class (Abstract base)
 * Individual states inherit from this to implement custom action behaviors.
 */
export class State {
    constructor(owner, stateMachine) {
        this.owner = owner;               // Entity that owns this state (e.g. Hero)
        this.stateMachine = stateMachine; // Ref to parent FSM
    }

    enter(...args) {}
    update(dt) {}
    exit() {}
}

/**
 * StateMachine Class
 * Orchestrates current active states, enforces transition validation,
 * and executes state-specific update ticks.
 */
export class StateMachine {
    constructor(owner) {
        this.owner = owner;
        this.states = new Map();
        this.currentState = null;
        this.currentStateName = '';
    }

    /**
     * Register a new state class instance
     */
    addState(name, stateInstance) {
        this.states.set(name, stateInstance);
    }

    /**
     * Safely transition into a new state
     */
    changeState(name, ...args) {
        if (this.currentStateName === name) return; // Already in this state
        if (!this.states.has(name)) {
            console.warn(`State "${name}" is not registered in this StateMachine.`);
            return;
        }

        // Exit previous state
        if (this.currentState) {
            this.currentState.exit();
        }

        // Transition
        const oldState = this.currentStateName;
        this.currentStateName = name;
        this.currentState = this.states.get(name);
        
        // Enter new state
        this.currentState.enter(...args);
    }

    /**
     * Run the current active state's logic loop
     */
    update(dt) {
        if (this.currentState) {
            this.currentState.update(dt);
        }
    }
}
