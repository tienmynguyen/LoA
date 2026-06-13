// Game Constants and Settings

export const TEAMS = {
    BLUE: 'BLUE',
    RED: 'RED',
    NEUTRAL: 'NEUTRAL'
};

export const SPAWN_COORDINATES = {
    BLUE_BASE: { x: -1, y: 0, z: 28 },
    RED_BASE: { x: 1, y: 0, z: -28 }
};

export const SPEED_SCALE = 0.055; // Multiplier to translate standard MOBA moveSpeed to Three.js units/sec

export const HERO_BASE_STATS = {
    GAREN: {
        baseHp: 620,
        baseAd: 66,
        baseArmor: 36,
        baseMoveSpeed: 380,
        attackRange: 1.25,
        attackSpeed: 0.625
    },
    ASHE: {
        baseHp: 570,
        baseAd: 59,
        baseArmor: 26,
        baseMoveSpeed: 375,
        attackRange: 6.0, // Ranged
        attackSpeed: 0.658
    },
    YASUO: {
        baseHp: 590,
        baseAd: 60,
        baseArmor: 30,
        baseMoveSpeed: 385,
        attackRange: 1.5,
        attackSpeed: 0.697
    }
};

export const MINION_STATS = {
    baseHp: 380,
    baseAd: 20,
    baseArmor: 15,
    baseMoveSpeed: 300,
    entityRadius: 0.4,
    attackRange: 1.2,
    aggroRange: 8.0,
    goldReward: 20,
    xpReward: 40
};
