/**
 * Oyun Aşaması 14: mission 6 of the 9th grade Physics laboratory, "Arşimet İlkesi" (FİZ.9.3.6, pure, tested in
 * tests/model/lab-arch.test.ts). Plan, card texts and "Hipotez kur" in place of "Tahmin et" (choice A) approved
 * 31 Dec 2026. The dynamometer of mission 5 again, now with an overflow can, a block of 200 cm³, the liquid pressure
 * on the block's faces and the king's crown. g = 10 N/kg. Metal densities: gold 19,3, silver 10,5, aluminium
 * 2,7 g/cm³. Each experiment: Hipotez kur → Ölç → Sonuç. Never write "MEB onaylı".
 */

import { G, type Experiment, type LabRow } from './lab';
import { LIQUIDS, type LiquidId } from './lab-liquid';
import { newton, type Part } from './lab-buoy';

export type BodyId = 'al100' | 'al200' | 'altin' | 'tac' | 'gumus';
/** The crown weighs as much as the gold bar (965 g) but takes 60 cm³: about three quarters gold, one quarter silver. */
const CROWN_G = 965;
export const BODIES: Record<BodyId, { name: string; short: string; tag: string; grams: number; volume: number; size: [number, number, number]; color: string }> = {
  al100: { name: 'Alüminyum blok', short: '100 cm³', tag: 'Alüminyum', grams: 270, volume: 100, size: [5, 4, 5], color: '#c9d0d6' },
  al200: { name: 'Büyük alüminyum blok', short: '200 cm³', tag: 'Büyük blok', grams: 540, volume: 200, size: [5, 8, 5], color: '#c9d0d6' },
  altin: { name: 'Altın külçe', short: 'Altın', tag: 'Altın', grams: CROWN_G, volume: 50, size: [5, 2, 5], color: '#e3b23c' },
  tac: { name: 'Kralın tacı', short: 'Taç', tag: 'Taç', grams: CROWN_G, volume: 60, size: [5, 4, 5], color: '#d8a53a' },
  gumus: { name: 'Gümüş külçe', short: 'Gümüş', tag: 'Gümüş', grams: CROWN_G, volume: CROWN_G / 10.5, size: [5, CROWN_G / 10.5 / 25, 5], color: '#d4d8dc' },
};
/** The block's faces are 5 cm × 5 cm = 25 cm² = 0,0025 m². */
export const FACE_M2 = 0.0025;

export type ArchKind = 'tasma' | 'model' | 'fark' | 'tac';
export interface ArchSetup {
  arch: ArchKind;
  body: BodyId;
  fluid: LiquidId;
  part: Part;
  /** when the whole body is under: how deep its top face is (cm) */
  depth: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const num = (n: number, d = 2) => n.toLocaleString('tr-TR', { maximumFractionDigits: d });
/** Weight in air (N). */
export const archWeight = (b: BodyId) => round2((BODIES[b].grams * G) / 1000);
/** The volume under the liquid = the liquid that runs out of the overflow can (cm³). */
export const displaced = (s: ArchSetup) => BODIES[s.body].volume * s.part;
/** The buoyant force (N) = the weight of the displaced liquid = V · d · g. */
export const archBuoyancy = (s: ArchSetup) => round2(displaced(s) * 1e-6 * LIQUIDS[s.fluid].density * G);
export const archWeightIn = (s: ArchSetup) => round2(archWeight(s.body) - archBuoyancy(s));
/** The liquid's pressure (Pa) and force (N) on the top and the bottom face of the fully sunk body. */
export function faceForces(s: ArchSetup) {
  const d = LIQUIDS[s.fluid].density;
  const top = (s.depth / 100) * d * G;
  const bottom = ((s.depth + BODIES[s.body].size[1]) / 100) * d * G;
  return { topPa: Math.round(top), bottomPa: Math.round(bottom), top: round2(top * FACE_M2), bottom: round2(bottom * FACE_M2), diff: round2((bottom - top) * FACE_M2) };
}
/** Density from the weight in air and the liquid it pushes out (g/cm³). */
export const densityOf = (b: BodyId) => Math.round((BODIES[b].grams / BODIES[b].volume) * 10) / 10;

export function archResult(s: ArchSetup): string {
  if (s.arch === 'fark') return `Fark = ${newton(faceForces(s).diff)}`;
  if (s.arch === 'tac') return `Taşan ${Math.round(displaced(s))} cm³`;
  return `Fk = ${newton(archBuoyancy(s))}`;
}

export const ARCH_COLUMNS: Record<ArchKind, string[]> = {
  tasma: ['Batan kısım', 'Havada → suda', 'Kaldırma kuvveti', 'Taşan su'],
  model: ['Batan hacim', 'Sıvı', 'Kaldırma kuvveti', 'V · d · g'],
  fark: ['Üst yüzü', 'Üst yüze ↓', 'Alt yüze ↑', 'Fark'],
  tac: ['Cisim', 'Suda', 'Taşan su', 'Kaldırma kuvveti', 'Yoğunluk'],
};
/** The notebook's cells after the row's name: [main text, small text under it]. */
export function archCells(s: ArchSetup): [string, string?][] {
  const fk = archBuoyancy(s);
  if (s.arch === 'tasma')
    return [[`${newton(archWeight(s.body))} → ${newton(archWeightIn(s))}`], [newton(fk)], [newton(fk), `${displaced(s)} cm³ su`]];
  if (s.arch === 'model') {
    const v = displaced(s) / 1e6;
    const d = LIQUIDS[s.fluid].density;
    return [
      [LIQUIDS[s.fluid].name, `${d.toLocaleString('tr-TR')} kg/m³`],
      [newton(fk)],
      [`= ${newton(round2(v * d * G))}`, `${num(v, 4)} · ${d.toLocaleString('tr-TR')} · 10`],
    ];
  }
  if (s.arch === 'fark') {
    const f = faceForces(s);
    return [
      [newton(f.top), `${f.topPa.toLocaleString('tr-TR')} Pa`],
      [newton(f.bottom), `${f.bottomPa.toLocaleString('tr-TR')} Pa`],
      [newton(f.diff), 'yukarı'],
    ];
  }
  return [[newton(archWeightIn(s))], [`${Math.round(displaced(s))} cm³`], [newton(fk)], [`${num(densityOf(s.body), 1)} g/cm³`]];
}

const set = (arch: ArchKind, body: BodyId, fluid: LiquidId = 'su', part: Part = 1, depth = 10): ArchSetup => ({ arch, body, fluid, part, depth });
const row = (id: string, label: string, short: string, setup: ArchSetup): LabRow<ArchSetup> => ({ id, label, short, setup });
const CONCLUDE = 'Deney defterine bak. Hangi sonuç ölçümlerle uyuşuyor?';

/** The four experiments of "Arşimet İlkesi", one per step (and archive card), in a fixed order. */
export const ARCH_EXPERIMENTS: Experiment<ArchSetup>[] = [
  {
    hypothesis: true,
    question: 'Taşırma kabı ağzına kadar su dolu; blok batınca taşan su küçük kaba akıp tartılacak. Kaldırma kuvveti ile taşan suyun ağırlığı arasında nasıl bir ilişki var?',
    predictions: ['Kaldırma kuvveti daha büyüktür', 'Kaldırma kuvveti daha küçüktür', 'İkisi eşittir'],
    right: 2,
    rows: [
      row('ceyrek', 'Dörtte biri batık', 'Dörtte biri', set('tasma', 'al100', 'su', 0.25)),
      row('yari', 'Yarısı batık', 'Yarısı', set('tasma', 'al100', 'su', 0.5)),
      row('tam', 'Tamamı batık', 'Tamamı', set('tasma', 'al100', 'su', 1)),
    ],
    conclude: CONCLUDE,
    conclusions: [
      { text: 'Kaldırma kuvveti, cismin yerinden çıkardığı sıvının ağırlığına eşittir.', ok: true },
      { text: 'Taşan suyun ağırlığı bloğun ağırlığına eşittir.', ok: false, why: 'Blok havada 2,7 N geliyor; tamamen batınca taşan su yalnızca 1 N geldi.' },
      { text: 'Blok ne kadar batarsa batsın aynı miktarda su taşar.', ok: false, why: 'Dörtte biri batınca 25, yarısı batınca 50, tamamı batınca 100 cm³ su taştı.' },
    ],
    showPressure: true,
  },
  {
    hypothesis: true,
    question: 'Kaldırma kuvvetini hangi matematiksel model verir? Hacmi 100 ve 200 cm³ olan bloklar suya ve tuzlu suya tamamen batırılacak.',
    predictions: ['Fk = V · d · g (batan hacim · sıvının yoğunluğu · g)', 'Fk = m · g (cismin kütlesi · g)', 'Fk = h · d · g (derinlik · sıvının yoğunluğu · g)'],
    right: 0,
    rows: [
      row('v100', 'Su · 100 cm³', '100 cm³', set('model', 'al100', 'su')),
      row('v200', 'Su · 200 cm³', '200 cm³', set('model', 'al200', 'su')),
      row('v200t', 'Tuzlu su · 200 cm³', '200 cm³', set('model', 'al200', 'tuzlu')),
    ],
    conclude: CONCLUDE,
    conclusions: [
      {
        text: 'Kaldırma kuvveti cismin kütlesiyle bulunur: Fk = m · g.',
        ok: false,
        why: 'm · g cismin ağırlığıdır: büyük blok havada 5,4 N geliyor ama suda 2 N kaldırma kuvveti gördü. Aynı blok tuzlu suda 2,4 N gördü; kütlesi değişmedi.',
      },
      { text: 'Batan hacim iki katına çıkınca kaldırma kuvveti de iki katına çıktı: Fk = V · d · g.', ok: true },
      {
        text: 'Kaldırma kuvveti derinlikle bulunur: Fk = h · d · g.',
        ok: false,
        why: 'h · d · g sıvı basıncının modelidir ve birimi pascaldır, newton değil. Bloklar aynı derinlikteyken kaldırma kuvveti 1 N ve 2 N çıktı.',
      },
    ],
    showPressure: true,
  },
  {
    hypothesis: true,
    question: 'Basınç ölçer bloğun üst ve alt yüzündeki sıvı basıncını ölçecek; yüzlerin alanı 25 cm². Sıvının bloğun yüzlerine yaptığı kuvvetler için hipotezin ne?',
    predictions: ['Üst yüze yapılan kuvvet daha büyüktür', 'Alt yüze yapılan kuvvet daha büyüktür', 'İki kuvvet eşittir'],
    right: 1,
    rows: [2, 8, 14].map((d) => row(`d${d}`, `Üstü ${d} cm derinde`, `${d} cm derinde`, set('fark', 'al100', 'su', 1, d))),
    conclude: CONCLUDE,
    conclusions: [
      { text: 'Derine inildikçe basınç arttığı için kaldırma kuvveti de artar.', ok: false, why: 'İki kuvvet de derinde büyüdü ama farkları her derinlikte 1 N kaldı.' },
      {
        text: 'Kaldırma kuvveti, sıvının bloğun üst yüzüne yaptığı kuvvettir.',
        ok: false,
        why: 'Üst yüze yapılan kuvvet aşağı doğrudur: 2 cm derinde 0,5 N, 14 cm derinde 3,5 N. Kaldırma kuvveti ise yukarı doğru ve hep 1 N.',
      },
      { text: 'Sıvı alt yüzü üst yüzden daha büyük bir kuvvetle iter; bu iki kuvvetin farkı kaldırma kuvvetidir.', ok: true },
    ],
    showPressure: true,
  },
  {
    hypothesis: true,
    question: 'Kralın tacı, altın külçe ve gümüş külçe havada aynı ağırlıkta: 9,65 N. Üçü de taşırma kabındaki suya tamamen batırılacak. Taç için hipotezin ne?',
    predictions: ['Taç saf altındır: altın külçe kadar su taşırır', 'Tacın içine gümüş karışmıştır: altından çok su taşırır', 'Ağırlıkları aynı olduğu için üçü de aynı miktarda su taşır'],
    right: 1,
    rows: (['altin', 'tac', 'gumus'] as BodyId[]).map((b) => row(b, BODIES[b].name, BODIES[b].short, set('tac', b))),
    conclude: CONCLUDE,
    conclusions: [
      { text: 'Taç saf altındır, çünkü havadaki ağırlığı altın külçeninkiyle aynıdır.', ok: false, why: 'Ağırlıkları aynı ama altın külçe 50 cm³, taç 60 cm³ su taşırdı.' },
      { text: 'Aynı ağırlıktaki cisimler aynı kaldırma kuvvetini görür.', ok: false, why: 'Altın 0,5 N, taç 0,6 N, gümüş 0,92 N kaldırma kuvveti gördü.' },
      { text: 'Taç altından daha çok su taşırdı: hacmi daha büyük, yoğunluğu daha küçük. Taç saf altın değil.', ok: true },
    ],
    showPressure: true,
  },
];

/** Free measuring after the mission. */
export const ARCH_FREE_ROWS: LabRow<ArchSetup>[] = [
  row('tasma-al-alkol', 'Taşırma kabı · alüminyum · alkol', 'Tamamı (alkol)', set('tasma', 'al100', 'alkol')),
  row('tasma-al-tuzlu', 'Taşırma kabı · alüminyum · tuzlu su', 'Tamamı (tuzlu su)', set('tasma', 'al100', 'tuzlu')),
  row('tasma-buyuk-yari', 'Taşırma kabı · büyük blok yarısı batık', 'Büyük blok yarısı', set('tasma', 'al200', 'su', 0.5)),
  row('model-100-alkol', 'Alkol · 100 cm³', '100 cm³', set('model', 'al100', 'alkol')),
  row('model-200-alkol', 'Alkol · 200 cm³', '200 cm³', set('model', 'al200', 'alkol')),
  row('model-100-tuzlu', 'Tuzlu su · 100 cm³', '100 cm³', set('model', 'al100', 'tuzlu')),
  row('fark-tuzlu-8', 'Yüzlerdeki kuvvet · tuzlu su · üstü 8 cm', '8 cm (tuzlu su)', set('fark', 'al100', 'tuzlu', 1, 8)),
  row('fark-buyuk-2', 'Yüzlerdeki kuvvet · büyük blok · üstü 2 cm', '2 cm (büyük blok)', set('fark', 'al200', 'su', 1, 2)),
  row('tac-tuzlu', 'Taç · tuzlu su', 'Taç', set('tac', 'tac', 'tuzlu')),
  row('altin-tuzlu', 'Altın külçe · tuzlu su', 'Altın', set('tac', 'altin', 'tuzlu')),
];

export const ARCH_NOTES = {
  hypothesis: 'Önce hipotezini kur: ölçmeden önce sence nasıl bir ilişki var?',
  agree: 'Ölçümler hipotezini doğruladı!',
  differ: 'Ölçümler hipotezini doğrulamadı. Sorun değil: bilim insanları da hipotezlerini ölçerek sınar.',
  tool: {
    tasma: 'Taşırma kabı ağzına kadar doludur; batan blok kadar su oluktan küçük kaba akar. 1 cm³ su 1 g, yani 0,01 N gelir.',
    model: 'V batan hacimdir, m³ ile: 1 cm³ = 0,000001 m³. Sıvıların yoğunlukları Görev 2’deki gibidir.',
    fark: 'Kuvvet = basınç · yüz alanı (F = P · A). Blok 5 cm × 5 cm × 4 cm; yan yüzlere yapılan kuvvetler birbirini dengeler.',
    tac: 'Hepsi havada 9,65 N. Öyküyü Arşimet’ten yaklaşık 200 yıl sonra Romalı mimar Vitruvius yazdı; olayın tam böyle yaşanıp yaşanmadığı bilinmez. Yoğunluklar: altın 19,3, gümüş 10,5 g/cm³.',
  } as Record<ArchKind, string>,
};

export function archBoard(kind: ArchKind): string[] {
  if (kind === 'tasma') return ['Arşimet ilkesi', "Fk = G − G'", 'Taşan su: 1 cm³ = 1 g'];
  if (kind === 'model') return ['Kaldırma kuvveti', 'Fk = ? · ? · g', 'V: m³ · d: kg/m³'];
  if (kind === 'fark') return ['Sıvı basıncı', 'P = h · d · g', 'F = P · A · A = 25 cm²'];
  return ['Altın taç', 'd = m / V', 'Altın 19,3 · Gümüş 10,5 g/cm³'];
}
