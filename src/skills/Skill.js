/**
 * Base Skill Class
 * Handles cooldowns, cast ranges, resource costs, skill levels, and base execution validation.
 */
export class Skill {
    /**
     * @param {string} name - Ability name
     * @param {BaseEntity} owner - The hero owning this skill
     * @param {Object} config - Config parameters
     */
    constructor(name, owner, config = {}) {
        this.name = name;
        this.owner = owner;
        this.cooldown = config.cooldown || 0;     // Cooldown in seconds (base, level 1)
        this.timer = 0;                            // Remaining cooldown timer
        this.manaCost = config.manaCost || 0;      // Mana cost
        this.range = config.range || 0;            // Maximum cast range
        this.castTime = config.castTime || 0.1;    // Cast lock duration (FSM Skill State time)

        // Skill level system: level 0 = locked/not learned
        this.level = 0;
        this.maxLevel = config.maxLevel || 5;
    }

    /** Is the skill learned (level >= 1)? */
    isLearned() {
        return this.level >= 1;
    }

    /** Can this skill be upgraded? */
    canUpgrade() {
        return this.level < this.maxLevel;
    }

    /** Upgrade skill by 1 level */
    upgrade() {
        if (this.canUpgrade()) {
            this.level++;
            return true;
        }
        return false;
    }

    isReady() {
        return this.timer <= 0;
    }

    update(dt) {
        if (this.timer > 0) {
            this.timer -= dt;
            if (this.timer < 0) this.timer = 0;

            if (this.owner && this.owner.events) {
                this.owner.events.emit('skillCooldown', {
                    skillName: this.name,
                    key: this.getSkillKey(),
                    timer: this.timer,
                    cooldown: this.cooldown
                });
            }
        }
    }

    getSkillKey() {
        if (!this.owner || !this.owner.skills) return null;
        for (const [key, skill] of Object.entries(this.owner.skills)) {
            if (skill === this) return key;
        }
        return null;
    }

    startCooldown() {
        this.timer = this.cooldown;
        if (this.owner && this.owner.events) {
            this.owner.events.emit('skillCooldown', {
                skillName: this.name,
                key: this.getSkillKey(),
                timer: this.timer,
                cooldown: this.cooldown
            });
        }
    }

    /**
     * Check if skill is castable (learned, off cooldown, and owner has enough resource)
     */
    canCast() {
        if (!this.isLearned()) {
            console.log(`❌ [Skill] ${this.name} is not yet learned (Level 0). Upgrade it first!`);
            return false;
        }
        if (!this.isReady()) return false;
        if (this.owner.state.currentMp < this.manaCost) {
            console.log(`❌ [Skill] ${this.owner.name} has insufficient mana for ${this.name}`);
            return false;
        }
        return true;
    }

    /**
     * Execute the skill logic
     * @param {Object} targetOrPos - Target entity or 3D position vector
     * @returns {boolean} - True if cast was successful
     */
    cast(targetOrPos) {
        if (!this.canCast()) return false;
        
        // Deduct resource
        this.owner.state.modifyMp(-this.manaCost);
        this.startCooldown();
        return true;
    }

    /**
     * Helper: returns a scaled value for this skill level from an array of values
     * e.g. scaleByLevel([50, 80, 110, 140, 170]) returns the value for current level
     */
    scaleByLevel(values) {
        const idx = Math.max(0, Math.min(this.level - 1, values.length - 1));
        return values[idx];
    }
}
