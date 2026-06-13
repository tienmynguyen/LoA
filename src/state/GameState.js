import { Inventory } from './Inventory.js';

/**
 * GameState Class
 * Manages an entity's progression (Level, XP, Gold), inventory, and calculates 
 * dynamic stats combining base values, level growth, and item modifiers.
 */
export class GameState {
    constructor(config = {}, owner = null) {
        this.owner = owner;

        // Core progression
        this.level = config.level || 1;
        this.xp = config.xp || 0;
        this.gold = config.gold || 0;
        
        // Inventory: Fixed 6 slots (managed by Inventory class)
        this.inventory = new Inventory(this);

        // Experience table for leveling up (Standard MOBA scaling)
        this.xpTable = config.xpTable || this._generateDefaultXpTable();

        // Base stats (at Level 1)
        this.baseStats = {
            maxHp: config.baseHp ?? 550,
            maxMp: config.baseMp ?? 300,
            ad: config.baseAd ?? 60,
            ap: config.baseAp ?? 0,
            attackSpeed: config.baseAttackSpeed ?? 0.625, // Attacks per second
            attackSpeedRatio: config.attackSpeedRatio ?? 0.625, // Used to compute bonus AS
            armor: config.baseArmor ?? 30,
            mr: config.baseMr ?? 30,
            moveSpeed: config.baseMoveSpeed ?? 330,
            hpRegen: config.baseHpRegen ?? 12.0, // Per 5 seconds (base 2.4/sec)
            mpRegen: config.baseMpRegen ?? 25.0  // Per 5 seconds (base 5.0/sec)
        };

        // Stat growth per level
        this.growthStats = {
            hp: config.growthHp ?? 85,
            mp: config.growthMp ?? 40,
            ad: config.growthAd ?? 3.5,
            ap: config.growthAp ?? 0,
            attackSpeed: config.growthAttackSpeed ?? 0.025, // +2.5% per level
            armor: config.growthArmor ?? 3.5,
            mr: config.growthMr ?? 1.25,
            hpRegen: config.growthHpRegen ?? 1.5, // per level growth
            mpRegen: config.growthMpRegen ?? 2.5  // per level growth
        };

        // Runtime dynamic values (initialized to full resources)
        this.currentHp = this.maxHp;
        this.currentMp = this.maxMp;

        // Callback hooks for state changes (useful for HUD updates)
        this.onLevelUp = (level) => {
            if (this.owner && this.owner.events) {
                this.owner.events.emit('levelChanged', level);
            }
            // Grant a skill point to heroes on every level-up
            if (this.owner && typeof this.owner.grantSkillPoint === 'function') {
                this.owner.grantSkillPoint();
            }
        };
        this.onHpChanged = (currentHp, maxHp) => {
            if (this.owner && this.owner.events) {
                this.owner.events.emit('hpChanged', { current: currentHp, max: maxHp });
            }
        };
        this.onMpChanged = (currentMp, maxMp) => {
            if (this.owner && this.owner.events) {
                this.owner.events.emit('mpChanged', { current: currentMp, max: maxMp });
            }
        };
        this.onGoldChanged = (gold) => {
            if (this.owner && this.owner.events) {
                this.owner.events.emit('goldChanged', gold);
            }
        };
        this.onInventoryChanged = (slots) => {
            if (this.owner && this.owner.events) {
                this.owner.events.emit('inventoryChanged', slots);
            }
        };
        this.onXpChanged = (xp, level) => {
            if (this.owner && this.owner.events) {
                this.owner.events.emit('xpChanged', { xp, level });
            }
        };

        // Buffs and Cooldowns tracking
        this.activeBuffs = [];
        this.cooldowns = {};
    }

    /**
     * Getters for dynamic stats (combining base + growth + items)
     */
    get maxHp() {
        const growth = this.growthStats.hp * (this.level - 1);
        const itemBonus = this._getItemBonus('hp');
        return Math.floor(this.baseStats.maxHp + growth + itemBonus);
    }

    get maxMp() {
        const growth = this.growthStats.mp * (this.level - 1);
        const itemBonus = this._getItemBonus('mp');
        return Math.floor(this.baseStats.maxMp + growth + itemBonus);
    }

    get ad() {
        const growth = this.growthStats.ad * (this.level - 1);
        const itemBonus = this._getItemBonus('ad');
        return Math.floor(this.baseStats.ad + growth + itemBonus);
    }

    get ap() {
        const growth = this.growthStats.ap * (this.level - 1);
        const itemBonus = this._getItemBonus('ap');
        return Math.floor(this.baseStats.ap + growth + itemBonus);
    }

    /**
     * Attack Speed Formula:
     * AttackSpeed = BaseAttackSpeed + (AttackSpeedRatio * BonusAttackSpeedPercent)
     * where BonusAttackSpeedPercent includes level growth and item bonuses.
     */
    get attackSpeed() {
        const levelBonusPercent = this.growthStats.attackSpeed * (this.level - 1);
        const itemBonusPercent = this._getItemBonus('attackSpeedPercent') / 100; // e.g. 15% -> 0.15
        const totalBonusPercent = levelBonusPercent + itemBonusPercent;
        
        const rawSpeed = this.baseStats.attackSpeed + (this.baseStats.attackSpeedRatio * totalBonusPercent);
        // Cap attack speed at standard MOBA limit (2.5 attacks/sec)
        return Math.min(2.5, Math.round(rawSpeed * 1000) / 1000);
    }

    get armor() {
        const growth = this.growthStats.armor * (this.level - 1);
        const itemBonus = this._getItemBonus('armor');
        return Math.floor(this.baseStats.armor + growth + itemBonus);
    }

    get mr() {
        const growth = this.growthStats.mr * (this.level - 1);
        const itemBonus = this._getItemBonus('mr');
        return Math.floor(this.baseStats.mr + growth + itemBonus);
    }

    get moveSpeed() {
        const itemBonus = this._getItemBonus('moveSpeed');
        const itemMultiplier = 1 + (this._getItemBonus('moveSpeedPercent') / 100);
        
        let activeMultiplier = 1.0;
        if (this.activeBuffs) {
            for (const buff of this.activeBuffs) {
                if (buff.type === 'SPEED_BUFF') {
                    activeMultiplier += (buff.value / 100);
                }
            }
        }
        
        return Math.floor((this.baseStats.moveSpeed + itemBonus) * itemMultiplier * activeMultiplier);
    }

    get hpRegen() {
        const growth = (this.growthStats.hpRegen || 0) * (this.level - 1);
        const itemBonus = this._getItemBonus('hpRegen');
        return this.baseStats.hpRegen + growth + itemBonus;
    }

    get mpRegen() {
        const growth = (this.growthStats.mpRegen || 0) * (this.level - 1);
        const itemBonus = this._getItemBonus('mpRegen');
        return this.baseStats.mpRegen + growth + itemBonus;
    }

    /**
     * Core Mutators
     */

    addExperience(amount) {
        if (this.level >= 18) return; // Cap level

        this.xp += amount;
        let leveledUp = false;

        while (this.level < 18 && this.xp >= this.xpTable[this.level]) {
            // Deduct required XP and increment level
            this.xp -= this.xpTable[this.level];
            this.level++;
            leveledUp = true;
        }

        if (this.onXpChanged) this.onXpChanged(this.xp, this.level);

        if (leveledUp) {
            // Restore health/mana on level up (MOBA standard)
            const oldMaxHp = this.maxHp;
            const oldMaxMp = this.maxMp;
            this.currentHp = this.maxHp;
            this.currentMp = this.maxMp;

            if (this.onLevelUp) this.onLevelUp(this.level);
            if (this.onHpChanged) this.onHpChanged(this.currentHp, this.maxHp);
            if (this.onMpChanged) this.onMpChanged(this.currentMp, this.maxMp);
        }
    }

    addGold(amount) {
        this.gold = Math.max(0, this.gold + amount);
        if (this.onGoldChanged) this.onGoldChanged(this.gold);
    }

    modifyHp(amount) {
        const previousHp = this.currentHp;
        this.currentHp = Math.max(0, Math.min(this.maxHp, this.currentHp + amount));
        if (this.currentHp !== previousHp && this.onHpChanged) {
            this.onHpChanged(this.currentHp, this.maxHp);
        }
    }

    modifyMp(amount) {
        const previousMp = this.currentMp;
        this.currentMp = Math.max(0, Math.min(this.maxMp, this.currentMp + amount));
        if (this.currentMp !== previousMp && this.onMpChanged) {
            this.onMpChanged(this.currentMp, this.maxMp);
        }
    }

    /**
     * Inventory Actions
     */

    buyItem(item) {
        return this.inventory.buyItem(item);
    }

    sellItem(slotIndex) {
        return this.inventory.sellItem(slotIndex);
    }

    /**
     * Internal Helpers
     */

    _getItemBonus(statName) {
        let total = 0;
        for (let i = 0; i < 6; i++) {
            const item = this.inventory.slots[i];
            if (item && item.stats && item.stats[statName]) {
                total += item.stats[statName];
            }
        }
        return total;
    }

    _generateDefaultXpTable() {
        // Standard progression curve: e.g., Level 1->2 needs 280, 2->3 needs 380, etc.
        const table = {};
        for (let lvl = 1; lvl < 18; lvl++) {
            if (lvl <= 5) {
                // Lower requirements for levels 1 to 5 to level up faster
                table[lvl] = 80 + (lvl * 20); // Lvl 1: 100, Lvl 2: 120, Lvl 3: 140, Lvl 4: 160, Lvl 5: 180
            } else {
                table[lvl] = 180 + (lvl * 100); 
            }
        }
        return table;
    }

    useItem(slotIndex) {
        return this.inventory.useItem(slotIndex);
    }

    update(dt) {
        // Passive regeneration: base/5 * dt
        if (this.currentHp < this.maxHp && this.currentHp > 0) {
            this.modifyHp((this.hpRegen / 5) * dt);
        }
        if (this.currentMp < this.maxMp && this.currentHp > 0) {
            this.modifyMp((this.mpRegen / 5) * dt);
        }

        // Update active buffs
        if (this.activeBuffs) {
            for (let i = this.activeBuffs.length - 1; i >= 0; i--) {
                const buff = this.activeBuffs[i];
                buff.elapsed += dt;

                if (buff.type === 'HEAL_OVER_TIME') {
                    this.modifyHp(buff.value * dt);
                }

                if (buff.elapsed >= buff.duration) {
                    this.activeBuffs.splice(i, 1);
                }
            }
        }
    }
}
