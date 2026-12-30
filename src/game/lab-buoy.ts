/**
 * Oyun Aşaması 13: mission 5 of the 9th grade Physics laboratory, "Kaldırma Kuvveti" (FİZ.9.3.5, pure, tested in
 * tests/model/lab-buoy.test.ts). Plan, card texts and "every experiment starts with Tasarla" (choice A) approved
 * 30 Dec 2026. A block of 100 cm³ hangs from a spring dynamometer and is lowered into the liquids of mission 2. The
 * buoyant force is worked out as the weight in air minus the weight in the liquid, Fk = V · d · g with g = 10 N/kg.
 * Each experiment: Tasarla (choose the fair test: only one thing changes) → Tahmin et → Ölç → Sonuç.
 * Never write "MEB onaylı".
 */

import { G, type Experiment, type LabRow } from './lab';
import { LIQUIDS, type LiquidId } from './lab-liquid';

/** Every block is 5 cm × 5 cm × 4 cm = 100 cm³. */
export const BLOCK_CM3 = 100;
export const BLOCK_SIZE: [number, number, number] = [5, 4, 5];
/** Densities of the metals in g/cm³, so a 100 cm³ block weighs 2,7 N, 7,9 N and 8,9 N. */
export type BlockId = 'al' | 'fe' | 'cu';
export const BLOCKS: Record<BlockId, { name: string; density: number; color: string }> = {
  al: { name: 'Alüminyum', density: 2.7, color: '#c9d0d6' },
  fe: { name: 'Demir', density: 7.9, color: '#6b7177' },
  cu: { name: 'Bakır', density: 8.9, color: '#c5743f' },
};
/** How much of the block is under the liquid. */
export type Part = 0.25 | 0.5 | 1;
/** The liquid in the beaker is 26 cm deep. */
export const LIQUID_CM = 26;

export interface BuoySetup {
  block: BlockId;
  fluid: LiquidId;
  part: Part;
  /** when the whole block is under: how deep its top face is (cm) */
  depth: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
/** Weight in air (N). */
export const weightAir = (b: BlockId) => round2((BLOCK_CM3 * BLOCKS[b].density * G) / 1000);
/** The buoyant force (N): the volume under the liquid (m³) · the liquid's density · g. */
export const buoyancy = (s: BuoySetup) => round2(BLOCK_CM3 * s.part * 1e-6 * LIQUIDS[s.fluid].density * G);
/** What the dynamometer shows with the block in the liquid (N). */
export const weightIn = (s: BuoySetup) => round2(weightAir(s.block) - buoyancy(s));

export const newton = (n: number) => `${n.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} N`;
const partText = (p: Part) => (p === 1 ? 'Tamamı' : p === 0.5 ? 'Yarısı' : 'Dörtte biri');

export const buoyResult = (s: BuoySetup) => `Fk = ${newton(buoyancy(s))}`;
export const BUOY_COLUMNS = ['Blok', 'Sıvı', 'Batan kısım', 'Havada → sıvıda', 'Kaldırma kuvveti'];
/** The notebook's cells after the block's name: [main text, small text under it]. */
export function buoyCells(s: BuoySetup): [string, string?][] {
  return [
    [LIQUIDS[s.fluid].name, `${LIQUIDS[s.fluid].density.toLocaleString('tr-TR')} kg/m³`],
    [partText(s.part), s.part === 1 ? `üstü ${s.depth} cm derinde` : `${BLOCK_CM3 * s.part} cm³`],
    [`${newton(weightAir(s.block))} → ${newton(weightIn(s))}`],
    [newton(buoyancy(s))],
  ];
}

const set = (block: BlockId, fluid: LiquidId, part: Part, depth = 10): BuoySetup => ({ block, fluid, part, depth });
const row = (id: string, label: string, short: string, setup: BuoySetup): LabRow<BuoySetup> => ({ id, label, short, setup });
const CONCLUDE = 'Deney defterine bak. Hangi sonuç ölçümlerle uyuşuyor?';
const DESIGN = (what: string) => `${what} Hangi üç ölçümü yapmalısın?`;
const TWO = (a: string, b: string) => `Burada iki şey birden değişiyor: ${a} ve ${b}. Fark hangisinden geldi, bilemezsin.`;

/** The four experiments of "Kaldırma Kuvveti", one per step (and archive card), in a fixed order. */
export const BUOY_EXPERIMENTS: Experiment<BuoySetup>[] = [
  {
    design: {
      question: DESIGN('Bloğun sıvıya batan kısmı kaldırma kuvvetini değiştirir mi?'),
      options: [
        { text: 'Alüminyum blok suda: dörtte biri, yarısı ve tamamı batık', ok: true },
        { text: 'Alüminyum blok: dörtte biri alkolde, yarısı suda, tamamı tuzlu suda batık', ok: false, why: TWO('batan kısım', 'sıvı') },
        { text: 'Dörtte biri batık alüminyum, yarısı batık demir, tamamı batık bakır blok suda', ok: false, why: TWO('batan kısım', 'blok') },
      ],
    },
    question: 'Alüminyum blok havada 2,7 N geliyor. Suya daha çok batırdıkça kaldırma kuvveti nasıl değişir?',
    predictions: ['Artar', 'Azalır', 'Değişmez'],
    right: 0,
    rows: [
      row('ceyrek', 'Dörtte biri batık', 'Alüminyum', set('al', 'su', 0.25)),
      row('yari', 'Yarısı batık', 'Alüminyum', set('al', 'su', 0.5)),
      row('tam', 'Tamamı batık', 'Alüminyum', set('al', 'su', 1)),
    ],
    conclude: CONCLUDE,
    conclusions: [
      { text: 'Cismin sıvıya batan kısmı büyüdükçe kaldırma kuvveti artar.', ok: true },
      {
        text: 'Kaldırma kuvveti, dinamometrenin gösterdiği değerdir.',
        ok: false,
        why: 'Dinamometre bloğun sıvıdaki ağırlığını gösterir: tamamı batıkken 1,7 N. Kaldırma kuvveti havadaki ağırlıktan bu değer çıkarılarak bulunur: 2,7 − 1,7 = 1 N.',
      },
      {
        text: 'Blok suya battıkça hafifler, çünkü kütlesi azalır.',
        ok: false,
        why: 'Bloğun kütlesi değişmedi; sudan çıkınca yine 2,7 N geliyor. Hafif görünmesinin nedeni suyun onu yukarı itmesi.',
      },
    ],
    showPressure: true,
  },
  {
    design: {
      question: DESIGN('Kaldırma kuvveti sıvının cinsine bağlı mı?'),
      options: [
        { text: 'Alüminyum blok alkolde, demir blok suda, bakır blok tuzlu suda tamamen batık', ok: false, why: TWO('sıvı', 'blok') },
        { text: 'Alüminyum blok tamamen batık: alkolde, suda ve tuzlu suda', ok: true },
        { text: 'Alüminyum blok alkolde dörtte biri, suda yarısı, tuzlu suda tamamı batık', ok: false, why: TWO('sıvı', 'batan kısım') },
      ],
    },
    question: 'Aynı blok alkolde, suda ve tuzlu suda tamamen batık. Kaldırma kuvveti hangisinde en büyük olur?',
    predictions: ['Alkolde', 'Tuzlu suda', 'Hepsinde aynı'],
    right: 1,
    rows: (['alkol', 'su', 'tuzlu'] as LiquidId[]).map((l) => row(l, LIQUIDS[l].name, 'Alüminyum', set('al', l, 1))),
    conclude: CONCLUDE,
    conclusions: [
      { text: 'Kaldırma kuvveti sıvının cinsine bağlı değildir.', ok: false, why: 'Ölçüm: alkolde 0,8 N, suda 1 N, tuzlu suda 1,2 N.' },
      { text: 'Alkol daha hafif bir sıvı olduğu için bloğu daha kolay kaldırır.', ok: false, why: 'Tersi ölçüldü: en küçük kaldırma kuvveti alkolde, 0,8 N.' },
      { text: 'Yoğunluğu büyük olan sıvı daha büyük kaldırma kuvveti uygular.', ok: true },
    ],
    showPressure: true,
  },
  {
    design: {
      question: DESIGN('Kaldırma kuvveti cismin ağırlığına bağlı mı?'),
      options: [
        { text: 'Alüminyum blok alkolde, demir blok suda, bakır blok tuzlu suda tamamen batık', ok: false, why: TWO('blok', 'sıvı') },
        { text: 'Dörtte biri batık alüminyum, yarısı batık demir, tamamı batık bakır blok suda', ok: false, why: TWO('blok', 'batan kısım') },
        { text: 'Aynı hacimde alüminyum, demir ve bakır blok suda tamamen batık', ok: true },
      ],
    },
    question: 'Üç blok da 100 cm³: alüminyum 2,7 N, demir 7,9 N, bakır 8,9 N. Suya tamamen batınca hangisine etki eden kaldırma kuvveti en büyük olur?',
    predictions: ['En ağır olan bakıra', 'En hafif olan alüminyuma', 'Hepsine aynı'],
    right: 2,
    rows: (['al', 'fe', 'cu'] as BlockId[]).map((b) => row(b, `${BLOCKS[b].name} blok`, BLOCKS[b].name, set(b, 'su', 1))),
    conclude: CONCLUDE,
    conclusions: [
      { text: 'Ağır cisimlere daha büyük kaldırma kuvveti etki eder.', ok: false, why: 'Bakır 8,9 N, alüminyum 2,7 N geliyor; ikisinde de kaldırma kuvveti 1 N.' },
      { text: 'Kaldırma kuvveti cismin ağırlığına bağlı değildir; aynı hacimde batan cisimler aynı kaldırma kuvvetini görür.', ok: true },
      {
        text: 'Demir ve bakır suda battığı için onlara kaldırma kuvveti etki etmez.',
        ok: false,
        why: 'Batan cisimlere de kaldırma kuvveti etki eder: demir blok havada 7,9 N, suda 6,9 N geldi.',
      },
    ],
    showPressure: true,
  },
  {
    design: {
      question: DESIGN('Tamamen batmış bloğu daha derine indirmek kaldırma kuvvetini değiştirir mi?'),
      options: [
        { text: 'Alüminyum blok suda tamamen batık; üstü 2, 10 ve 18 cm derinde', ok: true },
        { text: 'Üstü 2 cm derinde alüminyum, 10 cm derinde demir, 18 cm derinde bakır blok suda', ok: false, why: TWO('derinlik', 'blok') },
        { text: 'Alüminyum blok: alkolde 2 cm, suda 10 cm, tuzlu suda 18 cm derinde', ok: false, why: TWO('derinlik', 'sıvı') },
      ],
    },
    question: 'Blok suya tamamen battı. Daha derine indirirsek kaldırma kuvveti nasıl değişir?',
    predictions: ['Artar', 'Azalır', 'Değişmez'],
    right: 2,
    rows: [2, 10, 18].map((d) => row(`d${d}`, `Üstü ${d} cm derinde`, 'Alüminyum', set('al', 'su', 1, d))),
    conclude: CONCLUDE,
    conclusions: [
      { text: 'Derinde sıvı basıncı büyük olduğu için kaldırma kuvveti de büyür.', ok: false, why: 'Üç derinlikte de kaldırma kuvveti 1 N ölçüldü.' },
      { text: 'Tamamen batmış bir cisme etki eden kaldırma kuvveti derinliğe bağlı değildir.', ok: true },
      {
        text: 'Derine indikçe üstteki su bloğu aşağı bastırır, kaldırma kuvveti azalır.',
        ok: false,
        why: 'Dinamometre üç derinlikte de 1,7 N gösterdi; kaldırma kuvveti 1 N kaldı.',
      },
    ],
    showPressure: true,
  },
];

/** Free measuring after the mission: every block in every liquid, the parts and the depths. */
export const BUOY_FREE_ROWS: LabRow<BuoySetup>[] = [
  ...(['al', 'fe', 'cu'] as BlockId[]).flatMap((b) =>
    (['alkol', 'su', 'tuzlu'] as LiquidId[]).map((l) => row(`${b}-${l}`, `${BLOCKS[b].name} · ${LIQUIDS[l].name}`, BLOCKS[b].name, set(b, l, 1))),
  ),
  row('al-su-ceyrek', 'Alüminyum · Su · dörtte biri batık', 'Alüminyum', set('al', 'su', 0.25)),
  row('al-su-yari', 'Alüminyum · Su · yarısı batık', 'Alüminyum', set('al', 'su', 0.5)),
  row('al-su-d2', 'Alüminyum · Su · üstü 2 cm derinde', 'Alüminyum', set('al', 'su', 1, 2)),
  row('al-su-d18', 'Alüminyum · Su · üstü 18 cm derinde', 'Alüminyum', set('al', 'su', 1, 18)),
];

export const BUOY_NOTES = {
  design: 'Önce deneyini tasarla: soruya cevap verebilmek için yalnızca bir şey değişmeli.',
  designed: 'Güzel plan: yalnızca bir şey değişiyor. Şimdi tahmin et.',
  tool: 'Kaldırma kuvveti = havadaki ağırlık − sıvıdaki ağırlık. Her blok 100 cm³ (5 cm × 5 cm × 4 cm); ipin ağırlığı yok sayıldı.',
};
