import { Hero } from './Hero.js';
import { DecisiveStrikeSkill, JudgmentSkill } from './Garen.js';
import { VolleySkill, EnchantedArrowSkill } from './Ashe.js';
import { SteelTempestSkill, SweepingBladeSkill } from './Yasuo.js';

// Registry mapping JSON skill type strings to actual Skill subclasses
export const SKILL_REGISTRY = {
    "DecisiveStrike": DecisiveStrikeSkill,
    "Judgment": JudgmentSkill,
    "Volley": VolleySkill,
    "EnchantedArrow": EnchantedArrowSkill,
    "SteelTempest": SteelTempestSkill,
    "SweepingBlade": SweepingBladeSkill
};

/**
 * ConfigurableHero
 * A generic Hero subclass that constructs its stats and skills dynamically from a JSON entry.
 */
export class ConfigurableHero extends Hero {
    constructor(id, name, config, heroJsonConfig) {
        // Build stats config dynamically from JSON data
        const stats = heroJsonConfig.statsConfig || {};
        config.statsConfig = stats;
        config.entityRadius = heroJsonConfig.radius || 0.5;
        config.attackRange = heroJsonConfig.attackRange || stats.attackRange || 1.25;

        super(id, name, config);

        // Store reference to systems needed by skills
        this.scene = config.scene || null;
        this.projectileSystem = config.projectileSystem || null;
        this.entityManager = config.entityManager || null;

        // Custom Garen and Yasuo specific tracking variables for standard skills compatibility
        this.qEmpowered = false;
        this.isSpinning = false;
        this.spinTimer = 0;
        this.spinTickTimer = 0;
        this.isDashing = false;

        // Dynamically instantiate skills specified in JSON
        this.skills = {};
        if (heroJsonConfig.skills) {
            for (const [key, skillData] of Object.entries(heroJsonConfig.skills)) {
                const SkillClass = SKILL_REGISTRY[skillData.type];
                if (SkillClass) {
                    this.skills[key] = new SkillClass(this);
                    
                    // Apply override parameters from JSON
                    if (skillData.cooldown !== undefined) this.skills[key].cooldown = skillData.cooldown;
                    if (skillData.range !== undefined) this.skills[key].range = skillData.range;
                    if (skillData.manaCost !== undefined) this.skills[key].manaCost = skillData.manaCost;
                }
            }
        }
    }

    // Generic skill cast methods executing mapped skill keys
    castQ(targetPos) { this._castSkill('Q', targetPos); }
    castW(targetPos) { this._castSkill('W', targetPos); }
    castE(targetPos) { this._castSkill('E', targetPos); }
    castR(targetPos) { this._castSkill('R', targetPos); }

    _castSkill(key, targetPos) {
        const skill = this.skills[key];
        if (skill && skill.isReady()) {
            const target = targetPos || this.targetEntity;
            skill.cast(target, this.projectileSystem, this.entityManager, this.scene);
        }
    }

    // Support Garen custom spin method if judgment skill is attached
    startSpinning(scene) {
        this.isSpinning = true;
        this.spinTimer = 3.0; // 3 seconds spin
        this.spinTickTimer = 0;
        console.log(`🌀 [ConfigurableHero ${this.name}] judgment spin started.`);
    }

    // Support Yasuo custom dash method if sweeping blade is attached
    startDash(dir, distance, targetEntity) {
        this.isDashing = true;
        this.dashDir = dir;
        this.dashSpeed = 16.0;
        this.dashTimer = distance / this.dashSpeed;
        this.dashTargetEntity = targetEntity;
    }

    update(dt) {
        if (this.isDead) return;

        // Handle Garen judgment spin tick
        if (this.isSpinning) {
            this.spinTimer -= dt;
            this.spinTickTimer += dt;

            // Deal damage every 0.3s to nearby enemies
            if (this.spinTickTimer >= 0.3) {
                this.spinTickTimer = 0;
                if (this.entityManager) {
                    const myPos = this.body ? this.body.position : this.mesh.position;
                    const enemies = this.entityManager.getEntities();
                    for (const enemy of enemies) {
                        if (enemy.isDead || enemy.team === this.team) continue;
                        const enemyPos = enemy.body ? enemy.body.position : enemy.mesh.position;
                        const dist = Math.sqrt((enemyPos.x - myPos.x) ** 2 + (enemyPos.z - myPos.z) ** 2);
                        if (dist <= 3.0) { // Spin range
                            const isCrit = Math.random() < 0.20;
                            const dmg = isCrit ? this.state.ad * 1.5 : this.state.ad * 0.75;
                            enemy.takeDamage(dmg, 'PHYSICAL', this, isCrit);
                        }
                    }
                }
            }

            if (this.spinTimer <= 0) {
                this.isSpinning = false;
                console.log(`🌀 [ConfigurableHero ${this.name}] judgment spin finished.`);
            }
        }

        // Handle Yasuo dash tick
        if (this.isDashing) {
            this.dashTimer -= dt;
            if (this.body) {
                this.body.velocity.x = this.dashDir.x * this.dashSpeed;
                this.body.velocity.z = this.dashDir.z * this.dashSpeed;
            }
            if (this.dashTimer <= 0) {
                this.isDashing = false;
                if (this.body) {
                    this.body.velocity.set(0, 0, 0);
                }
                // Deal bonus sweep damage to target at end of dash
                if (this.dashTargetEntity && !this.dashTargetEntity.isDead) {
                    this.dashTargetEntity.takeDamage(this.state.ad + 20, 'PHYSICAL', this);
                }
            }
        }

        super.update(dt);
    }
}
