/**
 * Inventory Class
 * Manages item slots (holds 6 items), buying/selling logic, active usage, and
 * recipe-based combining of items.
 */
export class Inventory {
    constructor(gameState) {
        this.gameState = gameState;
        this.slots = new Array(6).fill(null);
    }

    /**
     * Checks what components of the target item's recipe are currently in the inventory.
     * @param {Object} targetItem - The item to check recipe for.
     * @returns {Object} { canCombine, matchedIndices, discount }
     */
    checkRecipe(targetItem) {
        if (!targetItem.recipe || targetItem.recipe.length === 0) {
            return {
                canCombine: false,
                matchedIndices: [],
                discount: 0
            };
        }

        const matchedIndices = [];
        const recipeCopy = [...targetItem.recipe];

        // Search through slots to match components
        for (let i = 0; i < this.slots.length; i++) {
            const item = this.slots[i];
            if (item) {
                const indexInRecipe = recipeCopy.indexOf(item.id);
                if (indexInRecipe !== -1) {
                    matchedIndices.push(i);
                    recipeCopy.splice(indexInRecipe, 1); // Consume from list so we don't match it twice
                }
            }
        }

        const canCombine = recipeCopy.length === 0;
        let discount = 0;
        matchedIndices.forEach(idx => {
            const compItem = this.slots[idx];
            discount += (compItem.price !== undefined ? compItem.price : compItem.cost);
        });

        return {
            canCombine,
            matchedIndices,
            discount
        };
    }

    /**
     * Determines if an item can be bought.
     * Checks gold amount and slot capacity (free slots + slots freed by consumed components).
     * @param {Object} item - The item to buy.
     * @returns {boolean}
     */
    canBuy(item) {
        const itemPrice = item.price !== undefined ? item.price : item.cost;
        const { matchedIndices, discount } = this.checkRecipe(item);
        const finalPrice = Math.max(0, itemPrice - discount);

        // Check if player has enough gold
        if (this.gameState.gold < finalPrice) {
            return false;
        }

        // Check slots availability:
        // Net slots required = 1 (the new item) - matchedIndices.length (components consumed)
        const freeSlots = this.slots.filter(s => s === null).length;
        const netSlotsRequired = 1 - matchedIndices.length;

        if (freeSlots < netSlotsRequired) {
            return false; // Not enough space
        }

        return true;
    }

    /**
     * Buy an item. Auto-combines components, deducts gold, and adds item to inventory.
     * @param {Object} item - The item to purchase.
     * @returns {boolean} True if purchase was successful.
     */
    buyItem(item) {
        if (!this.canBuy(item)) {
            return false;
        }

        const itemPrice = item.price !== undefined ? item.price : item.cost;
        const { matchedIndices, discount } = this.checkRecipe(item);
        const finalPrice = Math.max(0, itemPrice - discount);

        // Deduct gold
        this.gameState.addGold(-finalPrice);

        // Consume components (set matching slots to null)
        matchedIndices.forEach(idx => {
            this.slots[idx] = null;
        });

        // Place the bought item in the first empty slot
        const targetSlot = this.slots.indexOf(null);
        if (targetSlot !== -1) {
            this.slots[targetSlot] = { ...item }; // Copy the item object
        }

        // Re-evaluate current health/mana limits if items added stats
        this.gameState.modifyHp(0);
        this.gameState.modifyMp(0);

        // Trigger updates
        if (this.gameState.onGoldChanged) {
            this.gameState.onGoldChanged(this.gameState.gold);
        }
        if (this.gameState.onInventoryChanged) {
            this.gameState.onInventoryChanged(this.slots);
        }

        return true;
    }

    /**
     * Sell an item. Frees the slot, grants 70% refund, and recalculates stats.
     * @param {number} slotIndex - The index of the slot to sell from.
     * @returns {boolean} True if sell was successful.
     */
    sellItem(slotIndex) {
        if (slotIndex < 0 || slotIndex >= 6 || !this.slots[slotIndex]) {
            return false;
        }

        const item = this.slots[slotIndex];
        const itemPrice = item.price !== undefined ? item.price : item.cost;
        const refund = Math.floor(itemPrice * 0.7);

        // Free slot
        this.slots[slotIndex] = null;

        // Add refund gold
        this.gameState.addGold(refund);

        // Clamp HP/MP to new maximums if item stats changed
        this.gameState.currentHp = Math.min(this.gameState.currentHp, this.gameState.maxHp);
        this.gameState.currentMp = Math.min(this.gameState.currentMp, this.gameState.maxMp);

        // Trigger updates
        if (this.gameState.onGoldChanged) {
            this.gameState.onGoldChanged(this.gameState.gold);
        }
        if (this.gameState.onInventoryChanged) {
            this.gameState.onInventoryChanged(this.slots);
        }
        if (this.gameState.onHpChanged) {
            this.gameState.onHpChanged(this.gameState.currentHp, this.gameState.maxHp);
        }
        if (this.gameState.onMpChanged) {
            this.gameState.onMpChanged(this.gameState.currentMp, this.gameState.maxMp);
        }

        return true;
    }

    /**
     * Use an active item from the inventory.
     * @param {number} slotIndex - Slot containing the item.
     * @returns {boolean} True if the item was successfully activated.
     */
    useItem(slotIndex) {
        if (slotIndex < 0 || slotIndex >= 6) return false;
        const item = this.slots[slotIndex];
        if (!item || !item.active) return false;

        const now = performance.now();
        const nextUse = this.gameState.cooldowns[item.id] || 0;
        if (now < nextUse) {
            console.warn(`Item ${item.name} is on cooldown!`);
            return false;
        }

        // Apply cooldown
        if (item.cooldown) {
            this.gameState.cooldowns[item.id] = now + (item.cooldown * 1000);
        }

        // Apply active effect
        if (item.effect) {
            this.gameState.activeBuffs.push({
                type: item.effect.type,
                value: item.effect.value,
                duration: item.effect.duration,
                elapsed: 0,
                id: item.id
            });
        }

        // Consumable active items are removed (like Health Potion)
        this.slots[slotIndex] = null;
        
        if (this.gameState.onInventoryChanged) {
            this.gameState.onInventoryChanged(this.slots);
        }

        return true;
    }
}
