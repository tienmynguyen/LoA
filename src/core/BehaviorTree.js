/**
 * Behavior Tree Core Nodes
 */

export const BT_STATUS = {
    SUCCESS: 'SUCCESS',
    FAILURE: 'FAILURE',
    RUNNING: 'RUNNING'
};

export class BTNode {
    tick(blackboard) {
        return BT_STATUS.SUCCESS;
    }
}

/**
 * Selector Node (OR)
 * Evaluates children in order. Returns SUCCESS immediately if a child succeeds.
 * Returns RUNNING if a child is running. Returns FAILURE only if all children fail.
 */
export class Selector extends BTNode {
    constructor(children = []) {
        super();
        this.children = children;
    }

    tick(blackboard) {
        for (const child of this.children) {
            const status = child.tick(blackboard);
            if (status !== BT_STATUS.FAILURE) {
                return status;
            }
        }
        return BT_STATUS.FAILURE;
    }
}

/**
 * Sequence Node (AND)
 * Evaluates children in order. Returns FAILURE immediately if a child fails.
 * Returns RUNNING if a child is running. Returns SUCCESS only if all children succeed.
 */
export class Sequence extends BTNode {
    constructor(children = []) {
        super();
        this.children = children;
    }

    tick(blackboard) {
        for (const child of this.children) {
            const status = child.tick(blackboard);
            if (status !== BT_STATUS.SUCCESS) {
                return status;
            }
        }
        return BT_STATUS.SUCCESS;
    }
}

/**
 * Condition Node (Leaf)
 * Returns SUCCESS if conditionFn returns true, else FAILURE.
 */
export class Condition extends BTNode {
    constructor(conditionFn) {
        super();
        this.conditionFn = conditionFn;
    }

    tick(blackboard) {
        return this.conditionFn(blackboard) ? BT_STATUS.SUCCESS : BT_STATUS.FAILURE;
    }
}

/**
 * Action Node (Leaf)
 * Executes an action function. Returns SUCCESS, FAILURE, or RUNNING.
 */
export class Action extends BTNode {
    constructor(actionFn) {
        super();
        this.actionFn = actionFn;
    }

    tick(blackboard) {
        return this.actionFn(blackboard);
    }
}
