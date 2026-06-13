import { Garen } from '../entities/heroes/Garen.js';
import { Ashe } from '../entities/heroes/Ashe.js';
import { Yasuo } from '../entities/heroes/Yasuo.js';
import { Goku } from '../entities/heroes/Goku.js';
import { SonTung } from '../entities/heroes/SonTung.js';
import { Ronaldo } from '../entities/heroes/Ronaldo.js';
import { ConfigurableHero } from '../entities/heroes/ConfigurableHero.js';
import heroesData from '../data/heroes.json';

// Mapping class name strings from JSON to actual ES class imports
const CLASS_MAP = {
    "Garen": Garen,
    "Ashe": Ashe,
    "Yasuo": Yasuo,
    "Goku": Goku,
    "SonTung": SonTung,
    "Ronaldo": Ronaldo,
    "ConfigurableHero": ConfigurableHero
};

/**
 * HeroFactory
 * Generates fully initialized Hero instances based on data-driven JSON configurations.
 */
export class HeroFactory {
    /**
     * Instantiate a Hero based on JSON properties
     * @param {string} heroKey - Unique key inside heroes.json (e.g. 'garen', 'ashe', 'yasuo')
     * @param {string} instanceId - Unique entity instance ID (e.g. 'garen_p1', 'garen_ai')
     * @param {string} instanceName - Visual display name of the hero
     * @param {Object} config - Engine systems (mesh, body, scene, projectileSystem, etc.)
     * @returns {Hero} - Fully configured Hero instance
     */
    static createHero(heroKey, instanceId, instanceName, config = {}) {
        const heroJsonConfig = heroesData[heroKey];
        if (!heroJsonConfig) {
            console.error(`[HeroFactory] Hero key "${heroKey}" not found in JSON data!`);
            return null;
        }

        // Look up class mapping or fall back to ConfigurableHero
        const className = heroJsonConfig.class || 'ConfigurableHero';
        const HeroClass = CLASS_MAP[className] || ConfigurableHero;

        console.log(`[HeroFactory] Creating hero "${instanceName}" (${instanceId}) using class "${className}"`);

        // Inject JSON statsConfig, radius, and attackRange into config before constructor call
        const stats = heroJsonConfig.statsConfig || {};
        config.statsConfig = stats;
        config.entityRadius = heroJsonConfig.radius || config.entityRadius;
        config.attackRange = heroJsonConfig.attackRange || stats.attackRange || config.attackRange;

        let hero;
        if (HeroClass === ConfigurableHero) {
            hero = new ConfigurableHero(instanceId, instanceName, config, heroJsonConfig);
        } else {
            hero = new HeroClass(instanceId, instanceName, config);
        }

        // Let the beautiful procedural colors from EntityBuilder show instead of overriding them with a flat color
        return hero;
    }

    /**
     * Public roster data retrieval
     */
    static getHeroRosterData() {
        return heroesData;
    }
}
