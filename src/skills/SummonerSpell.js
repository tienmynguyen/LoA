import { Skill } from './Skill.js';

/**
 * SummonerSpell Class
 * Extends base Skill to implement global cooldown (GCD) and resource-less casting.
 */
export class SummonerSpell extends Skill {
    constructor(name, owner, config = {}) {
        super(name, owner, {
            cooldown: config.cooldown || 15.0,
            manaCost: 0,
            range: config.range || 6.0
        });
        this.key = config.key || ''; // 'D' or 'F'
        this.gcdDuration = config.gcdDuration !== undefined ? config.gcdDuration : 1.0; // 1.0s global cooldown
    }

    /**
     * Check both individual cooldown and owner's global cooldown
     */
    canCast() {
        if (this.owner.isDead) return false;
        if (!this.isReady()) return false;

        // Check shared global cooldown
        if (this.owner.summonerSpellGcd > 0) {
            console.log(`❌ [SummonerSpell] Global Cooldown active on ${this.owner.name} (${this.owner.summonerSpellGcd.toFixed(1)}s remaining)`);
            return false;
        }

        return true;
    }

    /**
     * Execute cast logic and trigger GCD
     */
    cast(targetPos, ...args) {
        if (!this.canCast()) return false;

        let success = true;
        if (this.castFn) {
            success = this.castFn(this.owner, targetPos, ...args);
        }

        if (success) {
            // Trigger individual cooldown
            this.startCooldown();

            // Apply GCD to the owner
            this.owner.summonerSpellGcd = this.gcdDuration;

            // Notify event system
            if (this.owner.events) {
                this.owner.events.emit('summonerCooldown', {
                    spellName: this.name,
                    key: this.key,
                    timer: this.timer,
                    cooldown: this.cooldown
                });
            }
        }

        return success;
    }

    update(dt) {
        // Cooldown tick
        const oldTimer = this.timer;
        super.update(dt);

        if (this.timer !== oldTimer && this.owner && this.owner.events) {
            this.owner.events.emit('summonerCooldown', {
                spellName: this.name,
                key: this.key,
                timer: this.timer,
                cooldown: this.cooldown
            });
        }
    }
}
