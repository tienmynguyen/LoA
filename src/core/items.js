export const ITEMS = [
    {
        id: 'long_sword',
        name: "Kiếm Dài",
        price: 350,
        cost: 350,
        stats: { ad: 10 },
        recipe: [],
        desc: "+10 Sức mạnh công kích (AD)",
        active: false
    },
    {
        id: 'bf_sword',
        name: "Kiếm B.F",
        price: 1300,
        cost: 1300,
        stats: { ad: 40 },
        recipe: [],
        desc: "+40 Sức mạnh công kích (AD)",
        active: false
    },
    {
        id: 'infinity_edge',
        name: "Vô Cực Kiếm",
        price: 3400,
        cost: 3400,
        stats: { ad: 70 },
        recipe: ['bf_sword', 'long_sword'],
        desc: "+70 Sức mạnh công kích (AD). Ghép từ Kiếm B.F và Kiếm Dài.",
        active: false
    },
    {
        id: 'ruby',
        name: "Hồng Ngọc",
        price: 400,
        cost: 400,
        stats: { hp: 150 },
        recipe: [],
        desc: "+150 Máu tối đa (HP)",
        active: false
    },
    {
        id: 'dagger',
        name: "Dao Găm",
        price: 300,
        cost: 300,
        stats: { attackSpeedPercent: 12 },
        recipe: [],
        desc: "+12% Tốc độ đánh",
        active: false
    },
    {
        id: 'boots',
        name: "Giày Thường",
        price: 300,
        cost: 300,
        stats: { moveSpeed: 25 },
        recipe: [],
        desc: "+25 Tốc độ di chuyển",
        active: false
    },
    {
        id: 'zeal',
        name: "Song Kiếm",
        price: 1400,
        cost: 1400,
        stats: { attackSpeedPercent: 18, moveSpeedPercent: 7 },
        recipe: ['dagger', 'boots'],
        desc: "+18% Tốc độ đánh, +7% Tốc độ di chuyển. Ghép từ Dao Găm và Giày.",
        active: false
    },
    {
        id: 'potion',
        name: "Bình Máu",
        price: 50,
        cost: 50,
        stats: {},
        recipe: [],
        desc: "Kích hoạt (1-6): Hồi 150 HP trong 5 giây (30 HP/s). Tiêu thụ khi dùng.",
        active: true,
        cooldown: 15,
        effect: {
            type: 'HEAL_OVER_TIME',
            value: 30, // 30 HP per second * 5s = 150 HP
            duration: 5
        }
    },
    {
        id: 'elixir',
        name: "Dược Phẩm Tốc Độ",
        price: 150,
        cost: 150,
        stats: {},
        recipe: [],
        desc: "Kích hoạt (1-6): Tăng 30% Tốc chạy trong 6 giây. Tiêu thụ khi dùng.",
        active: true,
        cooldown: 40,
        effect: {
            type: 'SPEED_BUFF',
            value: 30,
            duration: 6
        }
    }
];
