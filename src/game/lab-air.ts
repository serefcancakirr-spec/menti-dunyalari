/**
 * Oyun Aşaması 12: mission 4 of the 9th grade Physics laboratory, "Açık Hava Basıncı" (FİZ.9.3.4, pure, tested in
 * tests/model/lab-air.test.ts). Plan, card texts and the fixed order approved 29 Dec 2026. Same laboratory and
 * "Tahmin et → Ölç → Sonuç". The program asks for: air is a fluid like a liquid, a liquid's density is the same
 * everywhere but the air's is not, less air above you up high, Torricelli's experiment and the atm, high and low
 * pressure make the wind (renewable energy). Values: the mercury column P = h · d · g; heights from the International
 * Standard Atmosphere (15 °C at sea level), so nothing is made up. Never write "MEB onaylı".
 */

import { G, type Experiment, type LabRow } from './lab';

/** 1 atm in pascal, and the mercury column it holds up at sea level (cm). */
export const ATM = 101325;
export const MERCURY_CM = 76;
export const MERCURY_DENSITY = 13600;
/** How far the tilted tube leans from upright (degrees). */
export const TILT = 30;
export const TUBE_CM = 100;

/** Air pressure (Pa) at a height above sea level (m), the International Standard Atmosphere (up to 11 km). */
export function isaPressure(m: number): number {
  return ATM * Math.pow(1 - 2.25577e-5 * m, 5.25588);
}
/** The mercury column (cm of mercury) the air holds up there. */
export const mercuryAt = (m: number) => (isaPressure(m) / ATM) * MERCURY_CM;

export type TubeId = 'dik' | 'egik' | 'kalin';
export const TUBES: Record<TubeId, { name: string; radius: number; tilt: number }> = {
  dik: { name: 'Dik tüp', radius: 1, tilt: 0 },
  egik: { name: 'Eğik tüp', radius: 1, tilt: TILT },
  kalin: { name: 'Kalın tüp', radius: 2.2, tilt: 0 },
};
export type PlaceId = 'deniz' | 'bin' | 'iki' | 'uc' | 'agri';
export const PLACES: Record<PlaceId, { name: string; height: number }> = {
  deniz: { name: 'Deniz kenarı', height: 0 },
  bin: { name: 'Dağda 1.000 m', height: 1000 },
  iki: { name: 'Dağda 2.000 m', height: 2000 },
  uc: { name: 'Dağda 3.000 m', height: 3000 },
  agri: { name: 'Ağrı Dağı zirvesi', height: 5137 },
};

export type AirSetup =
  | { kind: 'torricelli'; tube: TubeId }
  | { kind: 'dag'; place: PlaceId }
  | { kind: 'karsilastir'; medium: 'su' | 'hava'; from: number; to: number }
  | { kind: 'oda'; a: number; b: number };
export type AirKind = AirSetup['kind'];

const tr = (n: number, digits = 0) => n.toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const hundred = (n: number) => Math.round(n / 100) * 100;

/** The mercury column's length along the tube (cm): longer when the tube leans, the upright height stays 76 cm. */
export const columnLength = (t: TubeId) => Math.round((MERCURY_CM / Math.cos((TUBES[t].tilt * Math.PI) / 180)) * 10) / 10;
/** The pressure of a 76 cm mercury column with g = 10 N/kg, as at school (Pa). */
export const mercuryPressure = () => Math.round((MERCURY_CM / 100) * MERCURY_DENSITY * G);
/** How much the pressure changes over a step (Pa): + deeper in water, − higher in the air. */
export function pressureChange(s: Extract<AirSetup, { kind: 'karsilastir' }>): number {
  if (s.medium === 'su') return Math.round((s.to - s.from) * 1000 * G);
  return -hundred(isaPressure(s.from) - isaPressure(s.to));
}
/** Which way the air goes between the rooms: 1 = A → B, −1 = B → A, 0 = it does not move. */
export const flowOf = (s: Extract<AirSetup, { kind: 'oda' }>) => Math.sign(s.a - s.b);
const flowText = (f: number) => (f > 0 ? 'A → B' : f < 0 ? 'B → A' : 'Akmıyor');

/** What is written above the set-up once it is measured. */
export function airResult(s: AirSetup): string {
  if (s.kind === 'torricelli') return `${MERCURY_CM} cm`;
  if (s.kind === 'dag') return `${tr(mercuryAt(PLACES[s.place].height), 1)} cmHg`;
  if (s.kind === 'karsilastir') {
    const d = pressureChange(s);
    return `${d > 0 ? '+' : '−'}${tr(Math.abs(d))} Pa`;
  }
  return flowText(flowOf(s));
}

export const AIR_COLUMNS: Record<AirKind, string[]> = {
  torricelli: ['Tüp', 'Cıvanın tüpteki boyu', 'Dikey yükseklik'],
  dag: ['Yer', 'Yükseklik', 'Cıva sütunu', 'Basınç'],
  karsilastir: ['Ortam', 'Aralık', 'Basınç değişimi'],
  oda: ['Düzenek', 'A odası', 'B odası', 'Hava akışı'],
};
/** The notebook's cells after the short name: [main text, small text under it]. */
export function airCells(s: AirSetup): [string, string?][] {
  if (s.kind === 'torricelli') return [[`${tr(columnLength(s.tube), 1)} cm`, TUBES[s.tube].tilt ? `${TILT}° eğik` : undefined], [`${MERCURY_CM} cm`]];
  if (s.kind === 'dag') {
    const m = PLACES[s.place].height;
    return [[`${tr(m)} m`], [`${tr(mercuryAt(m), 1)} cmHg`], [`${tr(hundred(isaPressure(m)))} Pa`]];
  }
  if (s.kind === 'karsilastir') {
    const unit = s.medium === 'su' ? 'm derinlik' : 'm yükseklik';
    const cm = Math.abs(pressureChange(s)) / ATM * MERCURY_CM;
    return [[`${tr(s.from)} → ${tr(s.to)} ${unit}`], [airResult(s), s.medium === 'hava' ? `${tr(cm, 1)} cmHg` : undefined]];
  }
  return [[`${tr(s.a)} hPa`], [`${tr(s.b)} hPa`], [flowText(flowOf(s))]];
}
/** Under the notebook in experiment 1: the column worked out in base units, and the atm. */
export const TORRICELLI_FORMULA = `P = h · d · g = 0,76 m · ${tr(MERCURY_DENSITY)} kg/m³ · ${G} N/kg = ${tr(mercuryPressure())} Pa`;

const tube = (t: TubeId): AirSetup => ({ kind: 'torricelli', tube: t });
const place = (p: PlaceId): AirSetup => ({ kind: 'dag', place: p });
const step = (medium: 'su' | 'hava', from: number, to: number): AirSetup => ({ kind: 'karsilastir', medium, from, to });
const rooms = (a: number, b: number): AirSetup => ({ kind: 'oda', a, b });
const CONCLUDE = 'Deney defterine bak. Hangi sonuç ölçümlerle uyuşuyor?';

/** The four experiments of "Açık Hava Basıncı", one per step (and archive card), in a fixed order. */
export const AIR_EXPERIMENTS: Experiment<AirSetup>[] = [
  {
    question: 'Cıva dolu tüpü cıva kabına ters çevirdik; cıva bir yere kadar inip duracak. Tüpü eğersek ya da daha kalın bir tüp kullansak cıva sütununun dikey yüksekliği nasıl değişir?',
    predictions: ['Eğik tüpte daha kısa olur', 'Kalın tüpte daha kısa olur', 'Hepsinde aynı olur'],
    right: 2,
    rows: (['dik', 'egik', 'kalin'] as TubeId[]).map((t) => ({ id: t, label: TUBES[t].name, short: TUBES[t].name, setup: tube(t) })),
    conclude: CONCLUDE,
    conclusions: [
      {
        text: 'Cıva tüpten boşalmadı, çünkü tüpün içindeki hava onu tutuyor.',
        ok: false,
        why: 'Tüpün üst ucu kapalı ve cıvanın üstünde hava yok, boşluk var. Cıvayı tutan, kaptaki cıvanın yüzeyine bastıran dışarıdaki hava.',
      },
      { text: 'Açık hava basıncı 76 cm yüksekliğindeki cıva sütununu dengeler; tüpün kalınlığı ve eğikliği bu yüksekliği değiştirmez.', ok: true },
      {
        text: 'Kalın tüpteki cıva daha ağır olduğu için daha alçakta durur.',
        ok: false,
        why: 'Kalın tüpte de dikey yükseklik 76 cm ölçüldü. Görev 2\'deki gibi: sıvı basıncı sıvının miktarına değil yüksekliğine bağlı.',
      },
    ],
    showPressure: true,
  },
  {
    question: 'Aynı düzeneği deniz kenarından dağın tepesine taşıyoruz. Yükseğe çıktıkça cıva sütunu nasıl değişir?',
    predictions: ['Uzar', 'Kısalır', 'Değişmez'],
    right: 1,
    rows: (['deniz', 'iki', 'agri'] as PlaceId[]).map((p) => ({
      id: p,
      label: `${PLACES[p].name} (${tr(PLACES[p].height)} m)`,
      short: PLACES[p].name,
      setup: place(p),
    })),
    conclude: CONCLUDE,
    conclusions: [
      { text: 'Yükseğe çıktıkça üstümüzdeki hava sütunu kısalır; açık hava basıncı azalır.', ok: true },
      {
        text: 'Yukarıda hava soğuk olduğu için cıva büzülür ve sütun kısalır.',
        ok: false,
        why: 'Cıvanın soğukta büzülmesi birkaç milimetreyi geçmez; ölçülen fark 36 cm\'den fazla. Kısalmanın nedeni üstteki havanın azalması.',
      },
      {
        text: 'Yükseklerde açık hava basıncı artar, çünkü Güneş\'e daha yakınız.',
        ok: false,
        why: 'Ölçüm tersini gösterdi: zirvede 39,8 cmHg, deniz kenarında 76 cmHg.',
      },
    ],
    showPressure: true,
  },
  {
    question: 'Suda her 10 m derine inince basınç hep aynı miktarda artar. Havada her 1.000 m yükselince basınç hep aynı miktarda mı azalır?',
    predictions: ['Evet, her 1.000 m\'de aynı azalır', 'Hayır, yukarılarda daha az azalır', 'Hayır, yukarılarda daha çok azalır'],
    right: 1,
    rows: [
      { id: 'su1', label: 'Suda 0 → 10 m derinlik', short: 'Su', setup: step('su', 0, 10) },
      { id: 'su2', label: 'Suda 10 → 20 m derinlik', short: 'Su', setup: step('su', 10, 20) },
      { id: 'hava1', label: 'Havada 0 → 1.000 m yükseklik', short: 'Hava', setup: step('hava', 0, 1000) },
      { id: 'hava2', label: 'Havada 4.000 → 5.000 m yükseklik', short: 'Hava', setup: step('hava', 4000, 5000) },
    ],
    conclude: CONCLUDE,
    conclusions: [
      {
        text: 'Hava da su gibi her yerde aynı yoğunluktadır.',
        ok: false,
        why: 'Öyle olsaydı her 1.000 m\'de basınç aynı miktarda azalırdı. Ölçüm: yere yakın 11.500 Pa, yukarıda 7.600 Pa azaldı.',
      },
      {
        text: 'Havada basınç değişmez; yalnızca sıvılarda değişir.',
        ok: false,
        why: 'Havada da değişti: 0 m\'den 1.000 m\'ye çıkınca 11.500 Pa azaldı.',
      },
      { text: 'Havanın yoğunluğu yerden yükseldikçe azalır; bu yüzden açık hava basıncı yükseklikle düzgün azalmaz.', ok: true },
    ],
    showPressure: true,
  },
  {
    question: 'İki odayı bir boruyla bağladık; borunun içinde bir fırıldak var. A odasında basınç 1.020 hPa, B odasında 1.000 hPa olursa hava hangi yöne akar?',
    predictions: ['A\'dan B\'ye', 'B\'den A\'ya', 'Hiç akmaz'],
    right: 0,
    rows: [
      { id: 'ab', label: 'A 1.020 hPa · B 1.000 hPa', short: '1. düzenek', setup: rooms(1020, 1000) },
      { id: 'esit', label: 'A 1.000 hPa · B 1.000 hPa', short: '2. düzenek', setup: rooms(1000, 1000) },
      { id: 'ba', label: 'A 1.000 hPa · B 1.020 hPa', short: '3. düzenek', setup: rooms(1000, 1020) },
    ],
    conclude: CONCLUDE,
    conclusions: [
      {
        text: 'Hava alçak basınçtan yüksek basınca doğru akar.',
        ok: false,
        why: 'Ölçüm tersini gösterdi: A 1.020 hPa, B 1.000 hPa iken hava A\'dan B\'ye aktı.',
      },
      { text: 'Hava yüksek basınçtan alçak basınca doğru akar; basınçlar eşitse akmaz. Rüzgâr böyle oluşur.', ok: true },
      {
        text: 'Rüzgârı fırıldak oluşturur.',
        ok: false,
        why: 'Basınçlar eşitken fırıldak hiç dönmedi. Havayı hareket ettiren basınç farkı; fırıldak yalnızca bu hareketi gösterir.',
      },
    ],
    showPressure: true,
  },
];

/** Free measuring after the mission: every set-up, and two more heights on the mountain. */
export const AIR_FREE_ROWS: LabRow<AirSetup>[] = [
  ...AIR_EXPERIMENTS[0].rows.map((r) => ({ ...r, id: `tup-${r.id}`, label: `Torricelli: ${r.label}` })),
  ...(['deniz', 'bin', 'iki', 'uc', 'agri'] as PlaceId[]).map((p) => ({
    id: `dag-${p}`,
    label: `${PLACES[p].name} (${tr(PLACES[p].height)} m)`,
    short: PLACES[p].name,
    setup: place(p),
  })),
  ...AIR_EXPERIMENTS[2].rows.map((r) => ({ ...r, id: `fark-${r.id}` })),
  ...AIR_EXPERIMENTS[3].rows.map((r) => ({ ...r, id: `oda-${r.id}`, label: `Odalar: ${r.label}` })),
];

export const AIR_NOTES = {
  mercury: 'Cıva zehirlidir; bu deney okulda yapılmaz, burada sanal olarak yapıyoruz.',
  atm: 'g\'yi 9,8 N/kg alınca yaklaşık 101.300 Pa çıkar. Buna 1 atmosfer (1 atm) denir.',
  isa: 'Dağdaki ve havadaki değerler bilimde kullanılan standart atmosfer modelinden hesaplandı (deniz seviyesinde 15 °C). Gerçek değerler havaya göre biraz değişir.',
  hpa: 'Hava durumu haritalarında basınç hektopaskal (hPa) ile yazılır: 1 hPa = 100 Pa. 1 atm yaklaşık 1.013 hPa\'dır.',
};
