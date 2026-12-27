/**
 * Oyun Aşaması 10: mission 2 of the 9th grade Physics laboratory, "Derinlik" (FİZ.9.3.2, pure, tested in
 * tests/model/lab-liquid.test.ts). Plan and card texts approved 27 Dec 2026. Same laboratory and "Tahmin et → Ölç →
 * Sonuç" as mission 1; the tool is a digital pressure probe lowered into the liquid (teacher's choice A). It shows only
 * the liquid's pressure (açık hava basıncı is mission 4). As the program says, there are no side-wall force
 * calculations. Values are real (g = 10 N/kg, as at school): P = h · d · g. Never write "MEB onaylı".
 */

import { G, type Experiment, type LabRow } from './lab';

export type LiquidId = 'alkol' | 'su' | 'tuzlu';
/** Densities in kg/m³ (alcohol 0,8 g/cm³; very salty water 1,2 g/cm³). */
export const LIQUIDS: Record<LiquidId, { name: string; density: number; color: string }> = {
  alkol: { name: 'Alkol', density: 800, color: '#dcd3f2' },
  su: { name: 'Su', density: 1000, color: '#62b6e6' },
  tuzlu: { name: 'Tuzlu su', density: 1200, color: '#2f7fb0' },
};
export const LIQUID_IDS: LiquidId[] = ['alkol', 'su', 'tuzlu'];

export type VesselId = 'genis' | 'tup' | 'huni';
export const VESSELS: Record<VesselId, { name: string }> = {
  genis: { name: 'Geniş kap' },
  tup: { name: 'İnce tüp' },
  huni: { name: 'Huni biçimli kap' },
};
/** Every vessel is 44 cm tall. */
export const VESSEL_HEIGHT = 44;

/** A vessel filled to `level` cm with a liquid, the probe's tip `depth` cm under the surface. */
export interface LiquidSetup {
  liquid: LiquidId;
  vessel: VesselId;
  level: number;
  depth: number;
}

/** Liquid pressure in pascal: P = h · d · g, h in metres (the probe shows only the liquid's pressure). */
export function liquidPressure(s: LiquidSetup): number {
  return Math.round((s.depth / 100) * LIQUIDS[s.liquid].density * G);
}
/** ["20 cm", "0,2 m"] */
export function depthParts(s: LiquidSetup): [string, string] {
  return [`${s.depth.toLocaleString('tr-TR')} cm`, `${(s.depth / 100).toLocaleString('tr-TR')} m`];
}
/** "1.000 kg/m³" */
export function densityText(id: LiquidId): string {
  return `${LIQUIDS[id].density.toLocaleString('tr-TR')} kg/m³`;
}
/** "P = h · d · g = 0,2 m · 1.000 kg/m³ · 10 N/kg = 2.000 Pa" */
export function formulaText(s: LiquidSetup): string {
  return `P = h · d · g = ${(s.depth / 100).toLocaleString('tr-TR')} m · ${densityText(s.liquid)} · ${G} N/kg = ${liquidPressure(s).toLocaleString('tr-TR')} Pa`;
}

const kap = (liquid: LiquidId, depth: number, vessel: VesselId = 'genis', level = 40): LiquidSetup => ({ liquid, vessel, level, depth });

/** The four experiments of "Derinlik", one per step (and archive card). */
export const DERINLIK_EXPERIMENTS: Experiment<LiquidSetup>[] = [
  {
    question: 'Basınç ölçeri suyun içinde daha derine indirirsek ölçtüğü basınç nasıl değişir?',
    predictions: ['Artar', 'Azalır', 'Değişmez'],
    right: 0,
    rows: [10, 20, 30].map((h) => ({ id: `d${h}`, label: `Su, ${h} cm derinlikte`, short: `${h} cm`, setup: kap('su', h) })),
    conclude: 'Deney defterine bak. Hangi sonuç ölçümlerle uyuşuyor?',
    conclusions: [
      {
        text: 'Derinlik arttıkça sıvı basıncı azalır.',
        ok: false,
        why: 'Defterine bak: 10 cm\'de 1.000 Pa, 30 cm\'de 3.000 Pa. Derine indikçe basınç azalmadı, arttı.',
      },
      { text: 'Derinlik arttıkça sıvı basıncı artar; derinlik iki katına çıkınca basınç da iki katına çıkar.', ok: true },
      {
        text: 'Sıvı basıncı yalnızca kabın dibinde vardır; ölçerin yerinin önemi yoktur.',
        ok: false,
        why: 'Ölçer suyun ortasında da basınç ölçtü: 10 cm\'de 1.000 Pa, 20 cm\'de 2.000 Pa. Basınç sıvının her yerinde var ve derinliğe bağlı.',
      },
    ],
    showPressure: true,
  },
  {
    question: 'Ölçer hep 20 cm derinlikte. Kaptaki sıvıyı değiştirirsek basınç değişir mi?',
    predictions: ['Değişmez, derinlik aynı', 'Yoğunluğu büyük olan sıvıda basınç büyük olur', 'Yoğunluğu küçük olan sıvıda basınç büyük olur'],
    right: 1,
    rows: LIQUID_IDS.map((l) => ({
      id: l,
      label: `${LIQUIDS[l].name} (${densityText(l)}), 20 cm`,
      short: LIQUIDS[l].name,
      setup: kap(l, 20),
    })),
    conclude: 'Derinlik hep 20 cm idi. Hangi sonuç ölçümlerle uyuşuyor?',
    conclusions: [
      {
        text: 'Aynı derinlikte bütün sıvıların basıncı aynıdır.',
        ok: false,
        why: 'Derinlik aynıydı ama ölçümler farklı çıktı: alkolde 1.600 Pa, tuzlu suda 2.400 Pa.',
      },
      {
        text: 'Hafif (yoğunluğu küçük) sıvılar daha çok bastırır.',
        ok: false,
        why: 'Yoğunluğu en küçük olan alkolde basınç en küçük çıktı (1.600 Pa).',
      },
      { text: 'Aynı derinlikte yoğunluğu büyük olan sıvının basıncı daha büyüktür.', ok: true },
    ],
    showPressure: true,
  },
  {
    question: 'Üç kapta da su 20 cm yükseklikte ama kapların biçimi ve içindeki su miktarı çok farklı. Kabın dibindeki basınç için ne dersin?',
    predictions: ['En çok su olan geniş kapta en büyük olur', 'İnce tüpte en büyük olur', 'Üçünde de aynı olur'],
    right: 2,
    rows: (['genis', 'tup', 'huni'] as VesselId[]).map((v) => ({
      id: v,
      label: `${VESSELS[v].name}, dipte (20 cm)`,
      short: VESSELS[v].name,
      setup: kap('su', 20, v, 20),
    })),
    conclude: 'Kaplardaki su miktarı çok farklıydı. Hangi sonuç ölçümlerle uyuşuyor?',
    conclusions: [
      {
        text: 'Sıvı ne kadar çoksa dipteki basınç o kadar büyük olur.',
        ok: false,
        why: 'Geniş kapta ince tüptekinden çok daha fazla su vardı ama ikisinde de 2.000 Pa ölçüldü.',
      },
      { text: 'Sıvı basıncı kabın şekline ve sıvının miktarına bağlı değildir; derinliğe bağlıdır.', ok: true },
      {
        text: 'Huni biçimli kapta su yanlara yaslandığı için dipte basınç oluşmaz.',
        ok: false,
        why: 'Huni biçimli kabın dibinde de 2.000 Pa ölçüldü; öteki kaplarla aynı.',
      },
    ],
    showPressure: true,
  },
  {
    question: 'A: alkol, 35 cm derinlik. B: su, 30 cm derinlik. C: tuzlu su, 20 cm derinlik. Hangisinde basınç en büyük?',
    predictions: ['A, çünkü en derin', 'C, çünkü en yoğun sıvı', 'B'],
    right: 2,
    rows: [
      { id: 'a', label: 'A: alkol, 35 cm derinlikte', short: 'A · Alkol', setup: kap('alkol', 35) },
      { id: 'b', label: 'B: su, 30 cm derinlikte', short: 'B · Su', setup: kap('su', 30) },
      { id: 'c', label: 'C: tuzlu su, 20 cm derinlikte', short: 'C · Tuzlu su', setup: kap('tuzlu', 20) },
    ],
    conclude: 'En derin A, en yoğun C ama en büyük basınç B\'de. Sıvı basıncını ne belirliyor?',
    conclusions: [
      {
        text: 'Yalnızca derinlik: en derin yerde basınç her zaman en büyüktür.',
        ok: false,
        why: 'A en derindi (35 cm) ama basıncı 2.800 Pa ile B\'nin 3.000 Pa\'ından küçük çıktı.',
      },
      {
        text: 'Yalnızca yoğunluk: en yoğun sıvıda basınç her zaman en büyüktür.',
        ok: false,
        why: 'C en yoğun sıvıydı ama basıncı 2.400 Pa ile en küçük çıktı.',
      },
      { text: 'Derinlik ile yoğunluk birlikte: P = h · d · g. B için bu çarpım en büyük.', ok: true },
    ],
    showPressure: true,
  },
];

/** Free measuring after the mission: every liquid at 10, 20 and 30 cm, and the thin tube and the funnel. */
export const LIQUID_FREE_ROWS: LabRow<LiquidSetup>[] = [
  ...LIQUID_IDS.flatMap((l) =>
    [10, 20, 30].map((h) => ({ id: `${l}-${h}`, label: `${LIQUIDS[l].name}, ${h} cm`, short: `${LIQUIDS[l].name}, ${h} cm`, setup: kap(l, h) })),
  ),
  { id: 'tup-20', label: 'İnce tüp, su, 20 cm', short: 'Tüp, 20 cm', setup: kap('su', 20, 'tup', 20) },
  { id: 'huni-20', label: 'Huni biçimli kap, su, 20 cm', short: 'Huni, 20 cm', setup: kap('su', 20, 'huni', 20) },
];

export const LIQUID_NOTES = {
  tool: 'Dijital basınç ölçer yalnızca sıvının yaptığı basıncı gösterir. Havanın yaptığı basıncı Görev 4\'te inceleyeceksin.',
};
