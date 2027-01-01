/**
 * Oyun Aşaması 15: mission 7 of the 9th grade Physics laboratory, "Bernoulli İlkesi" (FİZ.9.3.7, pure, tested in
 * tests/model/lab-flow.test.ts). Plan and card texts approved 1 Jan 2027; teacher's choice A: every experiment goes
 * "Tahmin et → Gözle → Açıkla" (the program's "tahmin et-gözle-açıkla" technique). The program gives Bernoulli's
 * principle as a concept and avoids its mathematical model, so no formula for it is shown; the numbers in the notebook
 * are observations (g = 10 N/kg, water 1.000 kg/m³, air 1,2 kg/m³, no friction). The paper gap is a simple model and
 * the screen says so. Never write "MEB onaylı".
 */

import type { Experiment, LabRow } from './lab';
import { newton } from './lab-buoy';

export type FlowKind = 'hortum' | 'boru' | 'kagit' | 'cati';
export interface FlowSetup {
  flow: FlowKind;
  /** hortum: the nozzle's opening (cm²); boru: the section's cross-section (cm²); kagit, cati: the air's speed (m/s) */
  value: number;
}

/** The tap is always open the same: 200 cm³ of water a second (in the hose and in the pipe). */
export const FLOW_CM3 = 200;
/** The hose's nozzle is held level, 20 cm above the tray: the water falls for 0,2 s. */
export const NOZZLE_CM = 20;
/** The pipe: the water column over the wide section is 30 cm; the pump keeps this. */
const PIPE_HEAD_CM = 31.25;
/** The model house's flat roof: 20 cm × 20 cm. */
export const ROOF_CM2 = 400;
/** Two sheets of paper hang 6 cm apart. */
export const PAPER_GAP_CM = 6;
const AIR_DENSITY = 1.2;

export const SECTIONS: Record<number, string> = { 4: 'Geniş', 2: 'Orta', 1: 'Dar' };

const round2 = (n: number) => Math.round(n * 100) / 100;
const num = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
export const ms = (n: number) => `${num(n)} m/s`;

/** The speed of the water (hose, pipe) or of the air (papers, roof), m/s. */
export function speedOf(s: FlowSetup): number {
  if (s.flow === 'hortum' || s.flow === 'boru') return round2(FLOW_CM3 / s.value / 100);
  return s.value;
}
/** How far from the nozzle the water lands (cm): it falls for 0,2 s. */
export const hoseRange = (s: FlowSetup) => Math.round(speedOf(s) * 100 * Math.sqrt((2 * NOZZLE_CM) / 100 / 10));
/** The height of the water column over a section of the pipe (cm): lower where the water is faster. */
export const pipeColumn = (s: FlowSetup) => round2(PIPE_HEAD_CM - (speedOf(s) ** 2 / 20) * 100);
/** The water's pressure on the pipe's wall there (Pa), from the column: P = h · d · g. */
export const wallPressure = (s: FlowSetup) => Math.round((pipeColumn(s) / 100) * 1000 * 10);
/** How much lower the pressure of the moving air is than the room's (Pa). */
export const airDrop = (s: FlowSetup) => round2((AIR_DENSITY * speedOf(s) ** 2) / 2);
/** The gap between the papers (cm), a simple model: 0,4 cm closer for every 1 m/s; 0 = they touch. */
export const paperGap = (s: FlowSetup) => Math.max(0, round2(PAPER_GAP_CM - 0.4 * speedOf(s)));
/** The force pulling the roof up (N) = the pressure difference · the roof's area. */
export const roofForce = (s: FlowSetup) => round2(airDrop(s) * (ROOF_CM2 / 10000));

const pa = (n: number) => `${Math.round(n).toLocaleString('tr-TR')} Pa`;

export function flowResult(s: FlowSetup): string {
  if (s.flow === 'hortum') return `${ms(speedOf(s))} · ${hoseRange(s)} cm`;
  if (s.flow === 'boru') return `${ms(speedOf(s))} · ${pa(wallPressure(s))}`;
  if (s.flow === 'kagit') return paperGap(s) === 0 ? 'Kâğıtlar değdi' : `Ara ${num(paperGap(s))} cm`;
  return `↑ ${newton(roofForce(s))}`;
}

export const FLOW_COLUMNS: Record<FlowKind, string[]> = {
  hortum: ['Hortum', 'Ağız', 'Sürat', 'Suyun gittiği yol'],
  boru: ['Bölüm', 'Kesit alanı', 'Sürat', 'Su sütunu', 'Çepere basınç'],
  kagit: ['Üfleme', 'Hava sürati', 'Arada basınç', 'Kâğıtların arası'],
  cati: ['Vantilatör', 'Rüzgâr sürati', 'Çatının üstünde', 'Yukarı kuvvet'],
};
/** The notebook's cells after the row's name: [main text, small text under it]. */
export function flowCells(s: FlowSetup): [string, string?][] {
  const v = speedOf(s);
  if (s.flow === 'hortum') return [[`${num(s.value)} cm²`], [ms(v)], [`${hoseRange(s)} cm`]];
  if (s.flow === 'boru') return [[`${num(s.value)} cm²`], [ms(v)], [`${num(pipeColumn(s))} cm`], [pa(wallPressure(s))]];
  const drop = airDrop(s);
  const lower: [string, string?] = drop === 0 ? ['Oda basıncı'] : [`${num(drop)} Pa az`, 'odadakinden'];
  if (s.flow === 'kagit') {
    const gap = paperGap(s);
    return [[ms(v)], lower, gap === 0 ? ['0 cm', 'değdiler'] : [`${num(gap)} cm`]];
  }
  return [[ms(v)], [`${num(drop)} Pa az`, 'evin içindekinden'], [newton(roofForce(s))]];
}

const set = (flow: FlowKind, value: number): FlowSetup => ({ flow, value });
const row = (id: string, label: string, short: string, setup: FlowSetup): LabRow<FlowSetup> => ({ id, label, short, setup });
const EXPLAIN = 'Deney defterine bak. Gözlemlerini hangi açıklama anlatıyor?';

/** The four experiments of "Bernoulli İlkesi", one per step (and archive card), in a fixed order. */
export const FLOW_EXPERIMENTS: Experiment<FlowSetup>[] = [
  {
    observe: true,
    question: 'Musluk hep aynı açık: her saniye 200 cm³ su akıyor. Hortumun ucunu sıkıp ağzını daraltırsak su nasıl çıkar?',
    predictions: ['Daha hızlı çıkar ve daha uzağa gider', 'Daha yavaş çıkar ve daha yakına düşer', 'Hiçbir şey değişmez'],
    right: 0,
    rows: [
      row('acik', 'Ağız açık (2 cm²)', 'Açık', set('hortum', 2)),
      row('yari', 'Yarı sıkılı (1 cm²)', 'Yarı sıkılı', set('hortum', 1)),
      row('sikili', 'Çok sıkılı (0,5 cm²)', 'Çok sıkılı', set('hortum', 0.5)),
    ],
    conclude: EXPLAIN,
    conclusions: [
      {
        text: 'Ağız daralınca daha az su çıkar; az su hafif olduğu için uzağa gider.',
        ok: false,
        why: 'Musluk hep aynı açıktı: her seferinde her saniye 200 cm³ su çıktı. Değişen suyun miktarı değil, sürati: 1 m/s’den 4 m/s’ye.',
      },
      { text: 'Akışkanın geçtiği yer daraldıkça akışkanın sürati artar.', ok: true },
      { text: 'Suyun sürati hortumun ağzına bağlı değildir.', ok: false, why: 'Ağız 2 cm²’den 1 cm²’ye inince sürat 1 m/s’den 2 m/s’ye çıktı.' },
    ],
    showPressure: false,
  },
  {
    observe: true,
    question:
      'Su geniş, orta ve dar bölümleri olan bir borudan akıyor. Her bölümün üstündeki ince borudaki su sütunu, suyun o bölümde boru çeperine yaptığı basıncı gösterir. Basınç nerede en küçüktür?',
    predictions: ['Geniş bölümde', 'Dar bölümde', 'Her bölümde aynıdır'],
    right: 1,
    rows: (
      [
        ['genis', 4],
        ['orta', 2],
        ['dar', 1],
      ] as const
    ).map(([id, a]) => row(id, `${SECTIONS[a]} bölüm (${a} cm²)`, SECTIONS[a], set('boru', a))),
    conclude: EXPLAIN,
    conclusions: [
      {
        text: 'Su dar yerde sıkıştığı için çeperlere daha çok bastırır.',
        ok: false,
        why: 'Dar bölümde su sütunu 11,25 cm’ye indi; geniş bölümde 30 cm idi. Çepere basınç dar yerde en küçük.',
      },
      { text: 'Dar bölümde su yavaşlar, bu yüzden basıncı azalır.', ok: false, why: 'Dar bölümde su yavaşlamadı, hızlandı: 0,5 m/s’den 2 m/s’ye.' },
      { text: 'Akışkanın sürati arttıkça boru çeperlerine yaptığı basınç azalır.', ok: true },
    ],
    showPressure: false,
  },
  {
    observe: true,
    question: 'İki kâğıt 6 cm arayla asılı. Aralarına önce yavaş, sonra hızlı üflenecek. Kâğıtlar ne olur?',
    predictions: ['Birbirinden uzaklaşır', 'Birbirine yaklaşır', 'Yerlerinde kalır'],
    right: 1,
    rows: [
      row('yok', 'Üfleme yok', 'Üfleme yok', set('kagit', 0)),
      row('yavas', 'Yavaş üfle (5 m/s)', 'Yavaş', set('kagit', 5)),
      row('hizli', 'Hızlı üfle (10 m/s)', 'Hızlı', set('kagit', 10)),
    ],
    conclude: EXPLAIN,
    conclusions: [
      { text: 'Üflenen hava kâğıtları iter, bu yüzden kâğıtlar açılır.', ok: false, why: 'Kâğıtlar açılmadı: araları 6 cm’den 2 cm’ye indi.' },
      { text: 'Aradaki hava hızlanınca basıncı azalır; dışarıdaki daha büyük basınç kâğıtları birbirine iter.', ok: true },
      {
        text: 'Hızlı akan hava kâğıtları kendine doğru çeker.',
        ok: false,
        why: 'Hava çekmez. Basınç ölçer aradaki havanın basıncının 60 Pa azaldığını gösterdi; kâğıtları dışarıdaki daha büyük basınç itti.',
      },
    ],
    showPressure: false,
  },
  {
    observe: true,
    question: 'Vantilatör model evin üstüne gittikçe hızlanan bir rüzgâr gönderecek. Çatı bir dinamometreyle tutuluyor. Çatıya ne olur?',
    predictions: ['Rüzgâr çatıyı aşağı bastırır', 'Çatı yukarı çekilir', 'Çatıya bir kuvvet etki etmez'],
    right: 1,
    rows: [5, 10, 15].map((v, i) => row(`v${v}`, `${i + 1}. kademe (${v} m/s)`, `${i + 1}. kademe`, set('cati', v))),
    conclude: EXPLAIN,
    conclusions: [
      { text: 'Rüzgâr çatıyı yalnızca yandan iter; çatıya yukarı doğru kuvvet etki etmez.', ok: false, why: 'Dinamometre çatıya yukarı doğru 0,6 N, 2,4 N ve 5,4 N kuvvet gösterdi.' },
      { text: 'Rüzgâr çatıyı yukarı çeker, çünkü hızlı hava kendine doğru çeker.', ok: false, why: 'Hava çekmez. Çatının üstünde basınç azaldı; çatıyı evin içindeki daha büyük basınç yukarı itti.' },
      { text: 'Çatının üstünde hava hızlanınca basınç azalır; evin içindeki daha büyük basınç çatıyı yukarı iter.', ok: true },
    ],
    showPressure: false,
  },
];

/** Free observing after the mission: every set-up, and faster air for the papers and the roof. */
export const FLOW_FREE_ROWS: LabRow<FlowSetup>[] = [
  ...FLOW_EXPERIMENTS[0].rows.map((r) => ({ ...r, id: `hortum-${r.id}`, label: `Hortum · ${r.label.toLocaleLowerCase('tr')}` })),
  ...FLOW_EXPERIMENTS[1].rows.map((r) => ({ ...r, id: `boru-${r.id}`, label: `Daralan boru · ${r.label.toLocaleLowerCase('tr')}` })),
  row('kagit-yavas', 'Kâğıtlar · yavaş üfle (5 m/s)', 'Yavaş', set('kagit', 5)),
  row('kagit-cok-hizli', 'Kâğıtlar · çok hızlı üfle (15 m/s)', 'Çok hızlı', set('kagit', 15)),
  row('cati-v10', 'Çatı · 2. kademe (10 m/s)', '2. kademe', set('cati', 10)),
  row('cati-v20', 'Çatı · fırtına (20 m/s)', 'Fırtına', set('cati', 20)),
];

export const FLOW_NOTES = {
  measure: 'Şimdi gözle. Bir düzenek seç ve "Gözle"ye dokun. Her gözlem deney defterine yazılır.',
  left: (n: number) => (n === 1 ? 'Bir gözlem kaldı. Öteki düzeneği seç.' : `${n} gözlem kaldı. Sıradaki düzeneği seç.`),
  agree: 'Tahminin gözlemle uyuştu!',
  differ: 'Gözlem tahmininden farklı çıktı. Sorun değil: bilim insanları da tahminlerini gözlemle sınar.',
  right: 'Evet! Bu açıklama gözlemlerle uyuşuyor.',
  tool: {
    hortum: 'Musluk hep aynı açık: her saniye 200 cm³ su akar; ağız değişse de bu değişmez. Hortumun ağzı 20 cm yükseklikte yatay tutulur; su ne kadar hızlı çıkarsa o kadar uzağa düşer.',
    boru: 'İnce borudaki su sütunu, suyun boru çeperine yaptığı basıncı gösterir: P = h · d · g (Görev 2). Sürtünme yok sayılır.',
    kagit: 'Basınç ölçer, kâğıtların arasındaki havanın basıncını odadaki havayla karşılaştırır. Kâğıtların yaklaşması basit bir modelle çizilir.',
    cati: 'Çatı 20 cm × 20 cm = 400 cm². Basınç ölçer çatının üstünü evin içiyle karşılaştırır. Kuvvet = basınç farkı · alan (Görev 6).',
  } as Record<FlowKind, string>,
};

/** The chalkboard; the answer of the first two experiments shows only once it is found. */
export function flowBoard(kind: FlowKind, known: boolean): string[] {
  if (kind === 'hortum') return ['Akış sürati', known ? 'A ↓ → v ↑' : 'A ↓ → v ?', 'A: ağız · v: sürat'];
  if (kind === 'boru') return ['Akış ve basınç', known ? 'v ↑ → P ↓' : 'v ↑ → P ?', 'v: sürat · P: basınç'];
  if (kind === 'kagit') return ['Hızlı hava', 'v ↑ → P ↓', 'v: sürat · P: basınç'];
  return ['Rüzgâr ve çatı', 'F = ΔP · A', 'Çatı: A = 400 cm²'];
}
