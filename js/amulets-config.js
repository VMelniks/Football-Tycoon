function amuletDescriptionNumber(value) { return String(value).replace(".", ","); }
// Item/economy parameters and enabled equipment bonuses live here.
const AMULET_CONFIG = {
  equipmentSlots: 2,
  inventorySlots: 36,
  inventorySlotBackground: "match/amulets/simpleAmulet.png",
  imageScales: { trickster: 1.35, seeker: 1.35 },
  essenceGemCost: 10,
  essenceBatchSizes: [1, 5],
  // Temporary testing rates. Production defaults: standard 0.01, rare 0.0001.
  dropChances: { standard: 0.5, rare: 0.3 },
  dropChanceOverrides: {},
  dogDropMultiplier: 2,
  hex: { id: "hex", name: "Амулет порчи", image: "match/amulets/HexAmulet.png", enemyPowerReduction: 1,
    qualityOrder: ["small", "normal", "legendary"], ritualMs: 2200 },
  bonuses: {
    beast: {
      effect: "dogCritChance", operation: "add",
      values: { small: 15, normal: 15, legendary: 15 },
      minimumIntervalMs: 100,
      additionalBonuses: [
        { effect: "dogCritMultiplier", operation: "add", values: { small: 0, normal: 3, legendary: 3 } },
        { effect: "dogIntervalReductionMs", operation: "add", values: { small: 0, normal: 0, legendary: 100 } },
      ],
      describe: (value, quality) => {
        const effects = AMULET_CONFIG.bonuses.beast.additionalBonuses;
        return [`+${value}% к шансу крита друга`,
          effects[0].values[quality] ? `+${effects[0].values[quality]} к множителю крита друга` : "",
          effects[1].values[quality] ? `−${amuletDescriptionNumber(effects[1].values[quality] / 1000)} с к интервалу ударов друга` : "",
        ].filter(Boolean).join("\n");
      },
    },
    strong_frost: {
      effect: "freezingChance", operation: "add",
      values: { small: 1, normal: 2, legendary: 3 },
      additionalBonuses: [{
        effect: "freezingTimeMs", operation: "add",
        values: { small: 0, normal: 0, legendary: 250 },
      }],
      describe: (value, quality) => `+${value}% к шансу заморозки${AMULET_CONFIG.bonuses.strong_frost.additionalBonuses[0].values[quality] ? `\n+${amuletDescriptionNumber(AMULET_CONFIG.bonuses.strong_frost.additionalBonuses[0].values[quality] / 1000)} с к длительности заморозки` : ""}`,
    },
    thought: {
      effect: "telekinesisPowerPercent", operation: "add",
      values: { small: 30, normal: 60, legendary: 100 },
      describe: (value) => `+${value}% к силе Телекинеза и Второго полушария`,
    },
    trickster: {
      effect: "delayChance", operation: "add",
      values: { small: 1, normal: 2, legendary: 3 },
      describe: (value) => `+${value}% к шансу затяжки`,
    },
    sage: {
      effect: "ballLifeMs", operation: "add",
      values: { small: 100, normal: 200, legendary: 300 },
      describe: (value) => `+${amuletDescriptionNumber(value / 1000)} с к жизни мячей`,
    },
    assassin: {
      effect: "playerCritChance", operation: "add",
      values: { small: 1, normal: 2, legendary: 3 },
      additionalBonuses: [{
        effect: "playerSpecialCritChance", operation: "add",
        values: { small: 2.5, normal: 5, legendary: 7.5 },
      }],
      describe: (value, quality) => `+${value}% к шансу крита\n+${amuletDescriptionNumber(AMULET_CONFIG.bonuses.assassin.additionalBonuses[0].values[quality])}% к шансу особого крита`,
    },
    berserker: {
      effect: "playerCritMultiplier", operation: "add",
      values: { small: 1, normal: 2, legendary: 3 },
      describe: (value) => `+${value} к множителю обычного крита`,
    },
    professional: {
      effect: "finalXpPercent", operation: "add",
      values: { small: 10, normal: 20, legendary: 30 },
      describe: (value) => `+${value}% итогового XP`,
    },
    wealth: {
      effect: "finalCoinPercent", operation: "add",
      values: { small: 10, normal: 20, legendary: 30 },
      describe: (value) => `+${value}% итогового дохода монет`,
    },
    seeker: {
      effect: "dropMultiplier", operation: "multiply",
      values: { small: 2, normal: 3, legendary: 4 },
      describe: (value) => `×${value} шанс найти амулет`,
    },
  },
  fusion: {
    small: { required: 3, result: "normal", essenceCost: 1 },
    normal: { required: 3, result: "legendary", essenceCost: 1 },
  },
  qualities: { small: "Малый", normal: "Обычный", legendary: "Легендарный" },
  types: [
    { id: "professional", name: "Амулет профессионала", weather: "normal", rarity: "standard", images: {
      small: "match/amulets/amuletPro1.png",
      normal: "match/amulets/amuletPro2.png",
      legendary: "match/amulets/amuletPro3.png",
    } },
    { id: "trickster", name: "Амулет хитреца", weather: "normal", rarity: "rare", images: {
      small: "match/amulets/amuletTrick1.png",
      normal: "match/amulets/amuletTrick2.png",
      legendary: "match/amulets/amuletTrick3.png",
    } },
    { id: "assassin", name: "Амулет ассасина", weather: "rain", rarity: "standard", images: {
      small: "match/amulets/assasinAmulet1.png",
      normal: "match/amulets/assasinAmulet2.png",
      legendary: "match/amulets/assasinAmulet3.png",
    } },
    { id: "berserker", name: "Амулет берсерка", weather: "rain", rarity: "rare", images: {
      small: "match/amulets/berserker1.png",
      normal: "match/amulets/berserker2.png",
      legendary: "match/amulets/berserker3.png",
    } },
    { id: "wealth", name: "Амулет богатства", weather: "autumn", rarity: "standard", images: {
      small: "match/amulets/goldenduckamulet1.png",
      normal: "match/amulets/goldenduckamulet2.png",
      legendary: "match/amulets/goldenduckamulet3.png",
    } },
    { id: "seeker", name: "Амулет искателя", weather: "autumn", rarity: "rare", images: {
      small: "match/amulets/seekeramulet1.png",
      normal: "match/amulets/seekeramulet2.png",
      legendary: "match/amulets/seekeramulet3.png",
    } },
    { id: "sage", name: "Амулет старейшины", weather: "snow", rarity: "standard", images: {
      small: "match/amulets/elder1.png",
      normal: "match/amulets/elder2.png",
      legendary: "match/amulets/elder3.png",
    } },
    { id: "strong_frost", name: "Амулет застывшей крови", weather: "snow", rarity: "rare", images: {
      small: "match/amulets/icedBlood.png",
      normal: "match/amulets/icedBlood2.png",
      legendary: "match/amulets/icedBlood3.png",
    } },
    { id: "beast", name: "Амулет зверя", weather: "night", rarity: "standard", images: {
      small: "match/amulets/beast1.png",
      normal: "match/amulets/beast2.png",
      legendary: "match/amulets/beast3.png",
    } },
    { id: "thought", name: "Амулет силы мысли", weather: "night", rarity: "rare", images: {
      small: "match/amulets/mindpower1.png",
      normal: "match/amulets/mindpower2.png",
      legendary: "match/amulets/mindpower3.png",
    } },
  ],
};

// Thirty explicit item definitions, addressed by a stable type_quality ID.
const AMULET_ITEMS = Object.fromEntries(AMULET_CONFIG.types.flatMap((type) =>
  Object.entries(AMULET_CONFIG.qualities).map(([quality, qualityName]) => {
    const id = `${type.id}_${quality}`;
    const bonus = AMULET_CONFIG.bonuses[type.id];
    const value = bonus?.values[quality] || 0;
    return [id, {
      ...type, id, typeId: type.id, quality, qualityName,
      description: bonus ? bonus.describe(value, quality) : "Бонус будет добавлен на следующем этапе. Сейчас характеристики не меняет.",
      image: type.images?.[quality] || `match/amulets/${id}.png`, imageAvailable: !!type.images?.[quality],
      bonus: {
        effect: bonus?.effect || type.id, operation: bonus?.operation || "add", value, enabled: !!bonus,
        additionalEffects: (bonus?.additionalBonuses || []).map((entry) => ({
          effect: entry.effect, operation: entry.operation, value: entry.values[quality],
        })),
      },
    }];
  }),
));

// Unique quest item, outside weather drops and quality-based fusion.
AMULET_ITEMS.hex = {
  id: "hex", typeId: "hex", name: AMULET_CONFIG.hex.name, unique: true,
  quality: "unique", qualityName: "Уникальный", image: AMULET_CONFIG.hex.image, imageAvailable: true,
  description: `−${AMULET_CONFIG.hex.enemyPowerReduction} к силе удара соперника`,
  bonus: { effect: "enemyPowerReduction", operation: "add", value: AMULET_CONFIG.hex.enemyPowerReduction,
    enabled: true, additionalEffects: [] },
};
