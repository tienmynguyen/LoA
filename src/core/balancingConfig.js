import { ITEMS } from './items.js';

// Central Balancing Parameters (Data-Driven Configuration)

export const BALANCING_CONFIG = {
    // ── HERO STATS ──────────────────────────────────────────────────────────
    heroes: {
        garen: {
            name: "Garen",
            baseHp: 620,
            growthHp: 84,
            baseMp: 100, // Garen is mana-less in standard but has MP bar here
            growthMp: 0,
            baseAd: 66,
            growthAd: 4.5,
            baseArmor: 36,
            growthArmor: 3.0,
            baseMoveSpeed: 380,
            attackRange: 1.25,
            attackSpeed: 0.625,
            growthAttackSpeed: 0.029, // +2.9% per level
        },
        ashe: {
            name: "Ashe",
            baseHp: 570,
            growthHp: 79,
            baseMp: 280,
            growthMp: 35,
            baseAd: 59,
            growthAd: 2.9,
            baseArmor: 26,
            growthArmor: 2.2,
            baseMoveSpeed: 375,
            attackRange: 6.0,
            attackSpeed: 0.658,
            growthAttackSpeed: 0.033, // +3.3% per level
        },
        yasuo: {
            name: "Yasuo",
            baseHp: 590,
            growthHp: 82,
            baseMp: 100,
            growthMp: 0,
            baseAd: 60,
            growthAd: 3.2,
            baseArmor: 30,
            growthArmor: 2.5,
            baseMoveSpeed: 385,
            attackRange: 1.5,
            attackSpeed: 0.697,
            growthAttackSpeed: 0.035, // +3.5% per level
        }
    },

    // ── MINION STATS & REWARDS ──────────────────────────────────────────────
    minions: {
        melee: {
            baseHp: 480,
            baseAd: 22,
            baseArmor: 15,
            baseMoveSpeed: 300,
            entityRadius: 0.4,
            attackRange: 1.2,
            aggroRange: 8.0,
            goldReward: 21,
            xpReward: 60
        },
        ranged: {
            baseHp: 320,
            baseAd: 15,
            baseArmor: 8,
            baseMoveSpeed: 300,
            entityRadius: 0.4,
            attackRange: 4.5,
            aggroRange: 8.0,
            goldReward: 14,
            xpReward: 45
        }
    },

    // ── JUNGLE MONSTERS & REWARDS ───────────────────────────────────────────
    monsters: {
        wolf: {
            name: "Murkwolf",
            baseHp: 800,
            baseAd: 35,
            baseArmor: 20,
            baseMoveSpeed: 340,
            entityRadius: 0.65,
            attackRange: 1.5,
            aggroRange: 6.0,
            leashRange: 10.0,
            goldReward: 65,
            xpReward: 95
        },
        golem: {
            name: "Krug Golem",
            baseHp: 1250,
            baseAd: 55,
            baseArmor: 35,
            baseMoveSpeed: 290,
            entityRadius: 0.85,
            attackRange: 1.6,
            aggroRange: 6.0,
            leashRange: 10.0,
            goldReward: 80,
            xpReward: 120
        }
    },

    // ── ITEMS & ACTIVE EFFECTS ──────────────────────────────────────────────
    items: ITEMS
};
