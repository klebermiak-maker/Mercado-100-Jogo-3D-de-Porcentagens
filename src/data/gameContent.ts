import {
  AchievementDef,
  BotOpponent,
  Challenge,
  ChallengeType,
  ChoiceTag,
  DifficultyTier,
  PlayerProgress,
  ProductDef,
  ProductId,
  ShopThemeDef,
  TutorialLesson,
} from '../types/game';

export const BOT_OPPONENTS: BotOpponent[] = [
  {
    id: 'bot_leo',
    name: 'Léo Curioso',
    tier: 'facil',
    avatarColor: '#0D9488',
    minMs: 6500,
    maxMs: 11200,
    accuracy: 0.78,
    description: 'Calcula com calma 10%, 25% e 50%. Ideal para aquecer!',
  },
  {
    id: 'bot_bia',
    name: 'Bia Relâmpago',
    tier: 'medio',
    avatarColor: '#2563EB',
    minMs: 4400,
    maxMs: 8000,
    accuracy: 0.88,
    description: 'Rápida no preço final e descontos de 20% a 75%.',
  },
  {
    id: 'bot_turbo',
    name: 'Robô 100% Turbo',
    tier: 'desafio',
    avatarColor: '#EA580C',
    minMs: 3200,
    maxMs: 6000,
    accuracy: 0.94,
    description: 'Super veloz em 5%, 15% e taxas percentuais!',
  },
];

export const PRODUCTS: ProductDef[] = [
  { id: 'skate', name: 'Skate Radical', category: 'Esportes', accentHex: '#EA580C' },
  { id: 'mochila', name: 'Mochila Aventura', category: 'Escolar', accentHex: '#2563EB' },
  { id: 'fone', name: 'Fone Estéreo Pro', category: 'Música', accentHex: '#0D9488' },
  { id: 'tenis', name: 'Tênis Veloz', category: 'Esportes', accentHex: '#E11D48' },
  { id: 'robo', name: 'Robô Curioso', category: 'Brinquedos', accentHex: '#0284C7' },
  { id: 'bola', name: 'Bola Campeã', category: 'Esportes', accentHex: '#16A34A' },
  { id: 'violao', name: 'Violão Acústico', category: 'Música', accentHex: '#D97706' },
  { id: 'camera', name: 'Câmera Retrô', category: 'Criativo', accentHex: '#7C3AED' },
];

export const AVATAR_COLORS = [
  '#2563EB',
  '#0D9488',
  '#EA580C',
  '#E11D48',
  '#16A34A',
  '#D97706',
  '#4F46E5',
  '#0284C7',
];

export const LEVEL_TITLES = [
  'Aprendiz de Ofertas',
  'Caçador de Descontos',
  'Explorador dos 10%',
  'Especialista em Promoções',
  'Mestre das Etiquetas',
  'Gerente da Feira',
  'Estrela da Matemática',
  'Gênio do 100%',
];

export function computeLevel(xp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const step = 120;
  const level = Math.min(50, Math.floor(xp / step) + 1);
  const currentLevelXp = xp % step;
  const title = LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, level - 1)];
  return {
    level,
    title,
    currentLevelXp,
    nextLevelXp: step,
    progressPct: Math.min(100, Math.round((currentLevelXp / step) * 100)),
  };
}

export function formatBRL(value: number): string {
  const isInt = Math.abs(value - Math.round(value)) < 0.001;
  return isInt
    ? `R$ ${Math.round(value)}`
    : `R$ ${value.toFixed(2).replace('.', ',')}`;
}

export const DIFFICULTY_META: Record<
  DifficultyTier,
  { label: string; shortDesc: string; xpReward: number; coinReward: number }
> = {
  facil: {
    label: 'Fácil · Iniciante',
    shortDesc: '10%, 25% e 50% com valores redondos',
    xpReward: 25,
    coinReward: 15,
  },
  medio: {
    label: 'Médio · Explorador',
    shortDesc: 'Preço final e descontos de 10% a 75%',
    xpReward: 40,
    coinReward: 25,
  },
  desafio: {
    label: 'Desafio · Mestre',
    shortDesc: '5%, 15%, 30%, 40% e descobrir a taxa %',
    xpReward: 60,
    coinReward: 40,
  },
};

export const SHOP_THEMES: ShopThemeDef[] = [
  {
    id: 'classica',
    name: 'Loja Ensolarada',
    description: 'Madeira clara, toldo coral e luz da manhã.',
    costCoins: 0,
    skyHex: '#EBF4FF',
    wallHex: '#F8FAFC',
    awningA: '#EA580C',
    awningB: '#FFF7ED',
    accentHex: '#EA580C',
  },
  {
    id: 'padaria',
    name: 'Padaria Dourada',
    description: 'Tons de caramelo, menta suave e aroma de pão quente.',
    costCoins: 90,
    skyHex: '#FEF3C7',
    wallHex: '#FFFBEB',
    awningA: '#0D9488',
    awningB: '#FEF3C7',
    accentHex: '#D97706',
  },
  {
    id: 'parque',
    name: 'Feira do Parque',
    description: 'Cores vibrantes de parque ao ar livre com toldo azul.',
    costCoins: 180,
    skyHex: '#DCFCE7',
    wallHex: '#F0FDF4',
    awningA: '#2563EB',
    awningB: '#FEF08A',
    accentHex: '#16A34A',
  },
  {
    id: 'espacial',
    name: 'Estação 100%',
    description: 'Vitrines futuristas em azul cobalto e detalhes dourados.',
    costCoins: 300,
    skyHex: '#1E293B',
    wallHex: '#0F172A',
    awningA: '#0284C7',
    awningB: '#E2E8F0',
    accentHex: '#0EA5E9',
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'primeira_venda',
    title: 'Primeira Oferta',
    description: 'Acerte o primeiro desafio no caixa 3D.',
    rewardCoins: 20,
    check: (p) => ({ unlocked: p.totalCorrect >= 1, progress: Math.min(1, p.totalCorrect), target: 1 }),
  },
  {
    id: 'mestre_10_porcento',
    title: 'Mestre dos 10%',
    description: 'Acerte 4 desafios usando 10% ou 20% de desconto.',
    rewardCoins: 45,
    check: (p) => ({ unlocked: p.tenPercentMastery >= 4, progress: Math.min(4, p.tenPercentMastery), target: 4 }),
  },
  {
    id: 'sequencia_5',
    title: 'Sequência Imbatível',
    description: 'Consiga 5 acertos seguidos sem errar.',
    rewardCoins: 60,
    check: (p) => ({ unlocked: p.bestStreak >= 5, progress: Math.min(5, p.bestStreak), target: 5 }),
  },
  {
    id: 'explorador_visual',
    title: 'Explorador dos 100 Blocos',
    description: 'Complete pelo menos 1 tutorial interativo.',
    rewardCoins: 35,
    check: (p) => ({
      unlocked: p.tutorialsCompleted >= 1,
      progress: Math.min(1, p.tutorialsCompleted),
      target: 1,
    }),
  },
  {
    id: 'cacador_promocoes',
    title: 'Caçador de Promoções',
    description: 'Acerte 10 desafios de desconto no total.',
    rewardCoins: 75,
    check: (p) => ({ unlocked: p.totalCorrect >= 10, progress: Math.min(10, p.totalCorrect), target: 10 }),
  },
  {
    id: 'modo_desafio',
    title: 'Mente Brilhante',
    description: 'Alcance o nível adaptativo Desafio · Mestre.',
    rewardCoins: 80,
    check: (p) => ({
      unlocked: p.difficultyTier === 'desafio',
      progress: p.difficultyTier === 'desafio' ? 1 : 0,
      target: 1,
    }),
  },
  {
    id: 'cofre_cheio',
    title: 'Cofre Cheio',
    description: 'Acumule 250 moedas no Mercado 100%.',
    rewardCoins: 50,
    check: (p) => ({ unlocked: p.coins >= 250, progress: Math.min(250, p.coins), target: 250 }),
  },
  {
    id: 'ranking_global',
    title: 'Campeão da Turma',
    description: 'Entre com Google e salve sua pontuação no Ranking Global.',
    rewardCoins: 50,
    check: (p) => ({
      unlocked: p.publishedToLeaderboard,
      progress: p.publishedToLeaderboard ? 1 : 0,
      target: 1,
    }),
  },
];

export const TUTORIALS: TutorialLesson[] = [
  {
    id: 'blocos_100',
    title: 'O Segredo dos 100 Blocos',
    subtitle: 'Entenda o que significa o símbolo %',
    recommendedFor: 'facil',
    defaultPrice: 100,
    defaultPercent: 25,
    explanation:
      'Porcentagem significa "por cem"! Olhe o painel de 100 blocos 3D na bancada: cada bloco vale 1%. Quando um produto custa R$ 100, cada bloco representa exatamente R$ 1.',
    tipFormula: '25% = 25 de cada 100 partes (ou 1/4 do total)',
    practiceQuestion: 'Se uma bola custa R$ 100 e tem 30% de desconto, quantos reais você economiza?',
    practicePrice: 100,
    practicePercent: 30,
    practiceType: 'desconto_valor',
    practiceAnswer: 30,
    practiceOptions: [20, 30, 70, 130],
  },
  {
    id: 'truque_10_25_50',
    title: 'Truques Rápidos: 10%, 25% e 50%',
    subtitle: 'Calcule de cabeça em segundos',
    recommendedFor: 'facil',
    defaultPrice: 80,
    defaultPercent: 10,
    explanation:
      'Para achar 50%, basta dividir o preço por 2 (metade). Para achar 25%, divida por 4 (metade da metade). Para achar 10%, divida por 10 (é só tirar um zero!).',
    tipFormula: '10% de R$ 80 = 80 ÷ 10 = R$ 8',
    practiceQuestion: 'Qual é o valor de 25% de desconto em uma mochila de R$ 80?',
    practicePrice: 80,
    practicePercent: 25,
    practiceType: 'desconto_valor',
    practiceAnswer: 20,
    practiceOptions: [10, 20, 40, 60],
  },
  {
    id: 'preco_final',
    title: 'Calculando o Preço Final',
    subtitle: 'Quanto você realmente paga no caixa',
    recommendedFor: 'medio',
    defaultPrice: 60,
    defaultPercent: 20,
    explanation:
      'Quando a pergunta pede o PREÇO FINAL, fazemos 2 passos: (1) descobrimos o valor do desconto em reais (blocos laranja) e (2) subtraímos esse desconto do preço original!',
    tipFormula: 'Preço Final = Preço Original − Desconto',
    practiceQuestion: 'Um fone custa R$ 60 com 50% de desconto. Qual é o preço final no caixa?',
    practicePrice: 60,
    practicePercent: 50,
    practiceType: 'preco_final',
    practiceAnswer: 30,
    practiceOptions: [10, 20, 30, 45],
  },
  {
    id: 'taxa_desconto',
    title: 'Descobrindo a Taxa de Desconto',
    subtitle: 'Como achar quantos % o preço caiu',
    recommendedFor: 'desafio',
    defaultPrice: 200,
    defaultPercent: 15,
    explanation:
      'Para calcular 15% ou 30%, encontre primeiro 10%! Exemplo: em R$ 200, 10% vale R$ 20 e 5% é a metade de 10% (R$ 10). Somando: 15% = R$ 20 + R$ 10 = R$ 30!',
    tipFormula: '15% = 10% + 5% · 30% = 3 × 10%',
    practiceQuestion: 'Um skate custa R$ 200 com 15% de desconto. Quanto você economiza?',
    practicePrice: 200,
    practicePercent: 15,
    practiceType: 'desconto_valor',
    practiceAnswer: 30,
    practiceOptions: [15, 20, 30, 170],
  },
];

const TAG_PALETTES = [
  'bg-[#FFF7ED] border-[#FB923C] text-[#9A3412]',
  'bg-[#EFF6FF] border-[#60A5FA] text-[#1E40AF]',
  'bg-[#ECFDF5] border-[#34D399] text-[#065F46]',
  'bg-[#FEFCE8] border-[#FACC15] text-[#854D0E]',
];

function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRandom<T>(arr: T[], rng: () => number = Math.random): T {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildChoices(
  correct: number,
  candidates: number[],
  unit: 'reais' | 'percentual',
  minVal: number,
  maxVal: number,
  rng: () => number = Math.random
): ChoiceTag[] {
  const unique = new Set<number>([correct]);
  for (const c of candidates) {
    if (unique.size >= 4) break;
    const rounded = Math.round(c);
    if (rounded >= minVal && rounded <= maxVal && rounded !== correct && rounded > 0) {
      unique.add(rounded);
    }
  }
  const offsets = unit === 'percentual' ? [5, 10, 15, 20, 25] : [4, 5, 8, 10, 12, 15, 20];
  let safety = 0;
  while (unique.size < 4 && safety < 40) {
    safety++;
    const delta = pickRandom(offsets, rng) * (rng() > 0.5 ? 1 : -1);
    const val = Math.round(correct + delta);
    if (val >= minVal && val <= maxVal && val > 0 && val !== correct) {
      unique.add(val);
    }
  }

  const values = shuffle(Array.from(unique), rng);
  const palettes = shuffle(TAG_PALETTES, rng);
  return values.map((val, idx) => ({
    id: `tag-${idx}-${val}`,
    label: unit === 'reais' ? formatBRL(val) : `${val}%`,
    numericValue: val,
    isCorrect: val === correct,
    colorClass: palettes[idx % palettes.length],
  }));
}

interface MathTemplate {
  price: number;
  percent: number;
  type: ChallengeType;
}

const EASY_TEMPLATES: MathTemplate[] = [
  { price: 100, percent: 10, type: 'desconto_valor' },
  { price: 100, percent: 25, type: 'desconto_valor' },
  { price: 100, percent: 50, type: 'desconto_valor' },
  { price: 40, percent: 50, type: 'desconto_valor' },
  { price: 60, percent: 50, type: 'desconto_valor' },
  { price: 80, percent: 25, type: 'desconto_valor' },
  { price: 80, percent: 10, type: 'desconto_valor' },
  { price: 50, percent: 10, type: 'desconto_valor' },
  { price: 40, percent: 25, type: 'desconto_valor' },
  { price: 100, percent: 20, type: 'preco_final' },
  { price: 60, percent: 50, type: 'preco_final' },
  { price: 20, percent: 50, type: 'preco_final' },
];

const MEDIUM_TEMPLATES: MathTemplate[] = [
  { price: 80, percent: 25, type: 'preco_final' },
  { price: 120, percent: 25, type: 'preco_final' },
  { price: 100, percent: 35, type: 'preco_final' },
  { price: 60, percent: 20, type: 'desconto_valor' },
  { price: 90, percent: 10, type: 'preco_final' },
  { price: 200, percent: 25, type: 'preco_final' },
  { price: 80, percent: 75, type: 'desconto_valor' },
  { price: 120, percent: 50, type: 'preco_final' },
  { price: 50, percent: 20, type: 'preco_final' },
  { price: 150, percent: 10, type: 'desconto_valor' },
  { price: 100, percent: 75, type: 'preco_final' },
  { price: 40, percent: 20, type: 'preco_final' },
];

const HARD_TEMPLATES: MathTemplate[] = [
  { price: 200, percent: 15, type: 'desconto_valor' },
  { price: 200, percent: 15, type: 'preco_final' },
  { price: 120, percent: 30, type: 'desconto_valor' },
  { price: 150, percent: 20, type: 'preco_final' },
  { price: 80, percent: 40, type: 'preco_final' },
  { price: 60, percent: 5, type: 'desconto_valor' },
  { price: 100, percent: 30, type: 'taxa_percentual' },
  { price: 80, percent: 25, type: 'taxa_percentual' },
  { price: 50, percent: 20, type: 'taxa_percentual' },
  { price: 200, percent: 40, type: 'taxa_percentual' },
  { price: 160, percent: 25, type: 'preco_final' },
  { price: 140, percent: 50, type: 'taxa_percentual' },
];

export function generateChallenge(
  tier: DifficultyTier,
  previousProductId?: ProductId | null,
  rng: () => number = Math.random,
  fixedId?: string
): Challenge {
  const pool =
    tier === 'facil' ? EASY_TEMPLATES : tier === 'medio' ? MEDIUM_TEMPLATES : HARD_TEMPLATES;
  const tpl = pickRandom(pool, rng);

  const availableProducts = PRODUCTS.filter((p) => p.id !== previousProductId);
  const product = pickRandom(availableProducts.length ? availableProducts : PRODUCTS, rng);

  const originalPrice = tpl.price;
  const discountPercent = tpl.percent;
  const discountAmount = Math.round((originalPrice * discountPercent) / 100);
  const finalPrice = originalPrice - discountAmount;

  let prompt = '';
  let promoBanner = '';
  let answerUnit: 'reais' | 'percentual' = 'reais';
  let correctValue = discountAmount;
  let distractors: number[] = [];
  let hint = '';
  let steps: string[] = [];
  let recommendedTutorialId = 'blocos_100';

  if (tpl.type === 'desconto_valor') {
    promoBanner = `${discountPercent}% OFF · De ${formatBRL(originalPrice)}`;
    prompt = `${product.name} custa ${formatBRL(originalPrice)} com ${discountPercent}% de desconto. Qual é o valor do desconto?`;
    answerUnit = 'reais';
    correctValue = discountAmount;
    distractors = [
      finalPrice,
      discountPercent,
      discountAmount + 10,
      Math.max(2, Math.round(discountAmount / 2)),
      discountAmount * 2,
    ];
    if (discountPercent === 50) {
      hint = `Dica: 50% é sempre a metade! Quanto é ${originalPrice} ÷ 2?`;
      steps = [`50% significa metade do preço.`, `${originalPrice} ÷ 2 = ${formatBRL(discountAmount)} de desconto.`];
      recommendedTutorialId = 'truque_10_25_50';
    } else if (discountPercent === 25) {
      hint = `Dica: 25% é um quarto! Divida ${originalPrice} por 4 (metade da metade).`;
      steps = [
        `Metade de ${formatBRL(originalPrice)} é ${formatBRL(originalPrice / 2)}.`,
        `Metade de ${formatBRL(originalPrice / 2)} é ${formatBRL(discountAmount)} (25%).`,
      ];
      recommendedTutorialId = 'truque_10_25_50';
    } else if (discountPercent === 10) {
      hint = `Dica: 10% é dividir por 10! Quanto é ${originalPrice} ÷ 10?`;
      steps = [`10% de ${formatBRL(originalPrice)} = ${originalPrice} ÷ 10 = ${formatBRL(discountAmount)}.`];
      recommendedTutorialId = 'truque_10_25_50';
    } else {
      const tenPct = originalPrice / 10;
      hint = `Dica: 10% de ${formatBRL(originalPrice)} é ${formatBRL(tenPct)}. Use isso para achar ${discountPercent}%!`;
      steps = [
        `10% de ${formatBRL(originalPrice)} = ${formatBRL(tenPct)}.`,
        `Logo, ${discountPercent}% de ${formatBRL(originalPrice)} = ${formatBRL(discountAmount)}.`,
      ];
      recommendedTutorialId = tier === 'desafio' ? 'taxa_desconto' : 'blocos_100';
    }
  } else if (tpl.type === 'preco_final') {
    promoBanner = `${discountPercent}% OFF · Antes ${formatBRL(originalPrice)}`;
    prompt = `${product.name} custava ${formatBRL(originalPrice)} e ganhou ${discountPercent}% de desconto. Qual é o preço final?`;
    answerUnit = 'reais';
    correctValue = finalPrice;
    distractors = [
      discountAmount,
      originalPrice - discountPercent,
      finalPrice + 10,
      Math.max(5, finalPrice - 10),
    ];
    hint = `Dica: Primeiro ache o desconto (${discountPercent}% de ${formatBRL(originalPrice)} = ${formatBRL(discountAmount)}), depois subtraia de ${formatBRL(originalPrice)}!`;
    steps = [
      `1º passo (desconto): ${discountPercent}% de ${formatBRL(originalPrice)} = ${formatBRL(discountAmount)}.`,
      `2º passo (preço final): ${formatBRL(originalPrice)} − ${formatBRL(discountAmount)} = ${formatBRL(finalPrice)}.`,
    ];
    recommendedTutorialId = 'preco_final';
  } else {
    promoBanner = `De ${formatBRL(originalPrice)} por ${formatBRL(finalPrice)}`;
    prompt = `${product.name} baixou de ${formatBRL(originalPrice)} para ${formatBRL(finalPrice)}! Qual foi a porcentagem de desconto?`;
    answerUnit = 'percentual';
    correctValue = discountPercent;
    distractors = [
      100 - discountPercent,
      discountAmount,
      discountPercent + 10,
      Math.max(5, discountPercent - 10),
    ];
    hint = `Dica: O desconto foi de ${formatBRL(discountAmount)}. Quantos % ${formatBRL(discountAmount)} representa de ${formatBRL(originalPrice)}?`;
    steps = [
      `Economia em reais: ${formatBRL(originalPrice)} − ${formatBRL(finalPrice)} = ${formatBRL(discountAmount)}.`,
      `${discountAmount} de ${originalPrice} equivale a ${discountPercent}% de desconto!`,
    ];
    recommendedTutorialId = 'taxa_desconto';
  }

  const choices = buildChoices(
    correctValue,
    distractors,
    answerUnit,
    answerUnit === 'percentual' ? 5 : 2,
    answerUnit === 'percentual' ? 90 : originalPrice + 20,
    rng
  );

  return {
    id: fixedId || `ch-${Date.now()}-${Math.floor(rng() * 10000)}`,
    tier,
    type: tpl.type,
    productId: product.id,
    productName: product.name,
    originalPrice,
    discountPercent,
    discountAmount,
    finalPrice,
    prompt,
    promoBanner,
    answerUnit,
    correctValue,
    choices,
    hint,
    steps,
    recommendedTutorialId,
  };
}

export function generateDuelDeck(
  tier: DifficultyTier,
  seed: number,
  rounds = 5
): Challenge[] {
  const rng = createSeededRng(seed);
  const deck: Challenge[] = [];
  let prevProduct: ProductId | null = null;
  for (let i = 0; i < rounds; i++) {
    const ch = generateChallenge(tier, prevProduct, rng, `duel-${seed}-r${i}`);
    deck.push(ch);
    prevProduct = ch.productId;
  }
  return deck;
}
