/**
 * Oyun Aşaması 11: mission 3 of the 9th grade Physics laboratory, "Baraj ve Su Kulesi" (FİZ.9.3.3, pure, tested in
 * tests/model/lab-daily.test.ts). Plan and card texts approved 28 Dec 2026 (teacher's choice A: the student picks
 * which station to look into first, as the program's "merak ettiği konuyu belirler"). Four models of everyday uses of
 * liquid pressure on the same bench, each "Tahmin et → Ölç → Sonuç"; the conclusion is "which of the three pieces of
 * information you found is right?" (the program's "topladığı bilgilerin doğru olup olmadığını değerlendirir").
 * Values are worked out with P = h · d · g (water, 1.000 kg/m³, g = 10 N/kg) and P = F / A. Never write "MEB onaylı".
 */

import { G, type Experiment, type LabRow } from './lab';

export type StationId = 'kule' | 'baraj' | 'hidrolik' | 'bilesik';
export const STATION_IDS: StationId[] = ['kule', 'baraj', 'hidrolik', 'bilesik'];
export const STATIONS: Record<StationId, { name: string; lead: string }> = {
  kule: { name: 'Su kulesi', lead: 'Su depoları neden yükseğe kurulur?' },
  baraj: { name: 'Baraj', lead: 'Baraj duvarları neden altta kalındır?' },
  hidrolik: { name: 'Hidrolik kaldıraç', lead: 'Kriko ağır bir arabayı nasıl kaldırır?' },
  bilesik: { name: 'Bileşik kaplar', lead: 'Çaydanlığın emziği neden yüksektir?' },
};

const WATER = 1000;
/** The water tower: the water's surface in the tank is 60 cm above the bench. */
export const TANK_LEVEL = 60;
export type HouseId = 'a' | 'b' | 'c';
/** Where each house's tap is: its height above the bench (cm) and whether it is far from the tower. */
export const HOUSES: Record<HouseId, { name: string; tap: number; far: boolean }> = {
  a: { name: 'A evi', tap: 10, far: false },
  b: { name: 'B evi', tap: 10, far: true },
  c: { name: 'C evi', tap: 40, far: false },
};
/** The dam models: the water is 40 cm deep in both lakes; the wide lake is three times as long. */
export const LAKE_DEPTH = 40;
export type LakeId = 'genis' | 'dar';
export const LAKES: Record<LakeId, { name: string }> = { genis: { name: 'Geniş göl' }, dar: { name: 'Dar göl' } };
/** The hydraulic lift: two syringes joined by a hose; the small piston (2 cm²) is pushed 6 cm with 10 N. */
export const SMALL_AREA = 2;
export const PUSH = 10;
export const PUSH_CM = 6;
/** Connected vessels: the water stands 15 cm high in every arm. */
export const CONNECTED_LEVEL = 15;
export type ConnectedId = 'caydanlik' | 'terazi' | 'kollar';
export const CONNECTED: Record<ConnectedId, { name: string; arms: string[] }> = {
  caydanlik: { name: 'Çaydanlık', arms: ['Gövde', 'Emzik'] },
  terazi: { name: 'Hortum su terazisi', arms: ['Sol uç', 'Sağ uç'] },
  kollar: { name: 'Üç kollu kap', arms: ['Geniş kol', 'İnce kol', 'Eğik kol'] },
};

export type DailySetup =
  | { station: 'kule'; house: HouseId }
  | { station: 'baraj'; lake: LakeId; depth: number }
  | { station: 'hidrolik'; big: number }
  | { station: 'bilesik'; set: ConnectedId };

const tr = (n: number) => n.toLocaleString('tr-TR');
const water = (cm: number) => Math.round((cm / 100) * WATER * G);

/** The tap's height under the water's surface in the tank (cm). */
export const heightDiff = (h: HouseId) => TANK_LEVEL - HOUSES[h].tap;
/** The hydraulic lift: the pressure everywhere in the liquid (Pa), the force on the big piston (N), how far it rises (cm). */
export const liftPressure = () => Math.round(PUSH / (SMALL_AREA / 10000));
export const liftForce = (big: number) => Math.round(liftPressure() * (big / 10000) * 1000) / 1000;
export const liftRise = (big: number) => Math.round(((SMALL_AREA * PUSH_CM) / big) * 100) / 100;

/** The pressure the probe shows (Pa), or null for connected vessels (they are measured with the ruler). */
export function dailyPressure(s: DailySetup): number | null {
  if (s.station === 'kule') return water(heightDiff(s.house));
  if (s.station === 'baraj') return water(s.depth);
  if (s.station === 'hidrolik') return liftPressure();
  return null;
}

/** What is written above the set-up once it is measured. */
export function dailyResult(s: DailySetup): string {
  if (s.station === 'hidrolik') return `${tr(liftForce(s.big))} N`;
  if (s.station === 'bilesik') return CONNECTED[s.set].arms.map(() => `${CONNECTED_LEVEL} cm`).join(' · ');
  return `${tr(dailyPressure(s)!)} Pa`;
}

/** The notebook's columns for each station (the first is the set-up's short name). */
export const DAILY_COLUMNS: Record<StationId, string[]> = {
  kule: ['Ev', 'Musluğun yüksekliği', 'Yükseklik farkı', 'Basınç'],
  baraj: ['Ölçüm yeri', 'Göl', 'Derinlik', 'Basınç'],
  hidrolik: ['Büyük piston', 'Basınç', 'Kuvvet', 'Yükselme'],
  bilesik: ['Düzenek', 'Kollardaki su yüksekliği'],
};
/** The notebook's cells after the short name: [main text, small text under it]. */
export function dailyCells(s: DailySetup): [string, string?][] {
  if (s.station === 'kule') {
    const h = heightDiff(s.house);
    return [[`${HOUSES[s.house].tap} cm`, HOUSES[s.house].far ? 'kuleden uzak' : 'kuleye yakın'], [`${h} cm`, `${tr(h / 100)} m`], [`${tr(water(h))} Pa`]];
  }
  if (s.station === 'baraj') return [[LAKES[s.lake].name], [`${s.depth} cm`, `${tr(s.depth / 100)} m`], [`${tr(water(s.depth))} Pa`]];
  if (s.station === 'hidrolik') return [[`${tr(liftPressure())} Pa`], [`${tr(liftForce(s.big))} N`], [`${tr(liftRise(s.big))} cm`]];
  return [[CONNECTED[s.set].arms.map((a) => `${a} ${CONNECTED_LEVEL} cm`).join(' · ')]];
}

const kule = (house: HouseId): DailySetup => ({ station: 'kule', house });
const baraj = (lake: LakeId, depth: number): DailySetup => ({ station: 'baraj', lake, depth });
const kaldirac = (big: number): DailySetup => ({ station: 'hidrolik', big });
const bilesik = (set: ConnectedId): DailySetup => ({ station: 'bilesik', set });
const INFO = 'Bu konuda üç bilgi buldun. Ölçümlerine göre hangisi doğru?';

/** The four stations of "Baraj ve Su Kulesi" in the order of the mission's steps (the student picks the order). */
export const DAILY_EXPERIMENTS: Experiment<DailySetup>[] = [
  {
    question: 'Kuleden üç eve su gidiyor. A ile B alçakta, B kuleden uzakta; C yüksekte. Hangi evin musluğunda su basıncı en büyük olur?',
    predictions: ['Kuleye yakın evlerde (A ve C)', 'Alçaktaki evlerde (A ve B); uzaklık fark etmez', 'Yüksekteki evde (C)'],
    right: 1,
    rows: [
      { id: 'a', label: 'A evi: alçakta, kuleye yakın', short: 'A evi', setup: kule('a') },
      { id: 'b', label: 'B evi: alçakta, kuleden uzak', short: 'B evi', setup: kule('b') },
      { id: 'c', label: 'C evi: yüksekte, kuleye yakın', short: 'C evi', setup: kule('c') },
    ],
    conclude: INFO,
    conclusions: [
      {
        text: 'Musluk kuleye ne kadar yakınsa su basıncı o kadar büyük olur.',
        ok: false,
        why: 'A kuleye yakın, B uzak; ama ikisinde de 5.000 Pa ölçüldü. Uzaklık basıncı değiştirmedi.',
      },
      { text: 'Musluktaki basınç, depodaki su yüzeyi ile musluk arasındaki yükseklik farkına bağlıdır. Bu yüzden depolar yükseğe kurulur.', ok: true },
      {
        text: 'Musluk ne kadar yüksekteyse su basıncı o kadar büyük olur.',
        ok: false,
        why: 'Tersi oldu: en yüksekteki C evinde basınç en küçük (2.000 Pa). Depodaki su yüzeyine en yakın musluk o.',
      },
    ],
    showPressure: true,
  },
  {
    question: 'Basınç ölçeri baraj duvarına dayayacağız. Sence duvara en büyük basınç nerede olur?',
    predictions: ['Duvarın üst kısmında', 'Duvarın dibinde', 'Duvarın her yerinde aynı'],
    right: 1,
    rows: [
      { id: 'genis-10', label: 'Geniş göl: duvarda, 10 cm derinlikte', short: 'Duvarda, 10 cm', setup: baraj('genis', 10) },
      { id: 'genis-40', label: 'Geniş göl: duvarın dibinde (40 cm)', short: 'Duvarın dibi', setup: baraj('genis', LAKE_DEPTH) },
      { id: 'dar-40', label: 'Dar göl: duvarın dibinde (40 cm)', short: 'Duvarın dibi', setup: baraj('dar', LAKE_DEPTH) },
    ],
    conclude: INFO,
    conclusions: [
      {
        text: 'Su yalnızca aşağı doğru bastırır; duvara basınç yapmaz.',
        ok: false,
        why: 'Ölçer duvara dayalıyken de basınç gösterdi: 10 cm\'de 1.000 Pa, dipte 4.000 Pa. Su duvara da bastırıyor.',
      },
      {
        text: 'Baraj gölü ne kadar büyükse duvara yapılan basınç o kadar büyük olur.',
        ok: false,
        why: 'Geniş gölün de dar gölün de duvarının dibinde 4.000 Pa ölçüldü. Gölün büyüklüğü değil, suyun derinliği önemli.',
      },
      { text: 'Duvara yapılan basınç derine indikçe artar; bu yüzden baraj duvarı altta daha kalın yapılır.', ok: true },
    ],
    showPressure: true,
  },
  {
    question: 'Küçük şırıngaya (2 cm²) 10 N ile bastırıyoruz. Hortumla bağlı öteki şırınganın pistonu büyüdükçe, o pistonu iten kuvvet nasıl değişir?',
    predictions: ['Azalır', 'Değişmez, hep 10 N', 'Artar'],
    right: 2,
    rows: [2, 6, 10].map((big) => ({ id: `p${big}`, label: `Öteki piston ${big} cm²`, short: `${big} cm²`, setup: kaldirac(big) })),
    conclude: INFO,
    conclusions: [
      { text: 'Basınç sıvının her yerine aynen iletilir; büyük pistonun alanı kaç katsa kuvvet o kadar kat büyür, ama piston o kadar az yükselir.', ok: true },
      {
        text: 'Hidrolik sistem kuvveti bedavaya büyütür; büyük piston da küçük piston kadar yol alır.',
        ok: false,
        why: 'Küçük piston her seferinde 6 cm indi ama 10 cm²\'lik piston yalnızca 1,2 cm yükseldi. Kuvvet büyüdü, yol kısaldı.',
      },
      {
        text: 'Sıvı sıkıştığı için kuvvet büyür.',
        ok: false,
        why: 'Sıvı sıkışmadı: küçük şırıngadan çıkan 12 cm³ sıvının hepsi öteki şırıngaya geçti. Basınç her ölçümde aynıydı: 50.000 Pa.',
      },
    ],
    showPressure: true,
  },
  {
    question: 'Altları birbirine bağlı kaplara su dökeceğiz. Kolların biçimi ve genişliği farklı. Su, kollarda nereye kadar çıkar?',
    predictions: ['Geniş kolda daha yükseğe çıkar', 'Her kolda aynı yüksekliğe çıkar', 'Eğik kolda daha alçakta kalır'],
    right: 1,
    rows: [
      { id: 'caydanlik', label: 'Çaydanlık: gövde ve emzik', short: 'Çaydanlık', setup: bilesik('caydanlik') },
      { id: 'terazi', label: 'Hortum su terazisi: iki uç', short: 'Su terazisi', setup: bilesik('terazi') },
      { id: 'kollar', label: 'Üç kollu kap: geniş, ince ve eğik kol', short: 'Üç kollu kap', setup: bilesik('kollar') },
    ],
    conclude: INFO,
    conclusions: [
      {
        text: 'Su, geniş kolda daha yükseğe çıkar, çünkü orada daha çok su vardır.',
        ok: false,
        why: 'Defterine bak: geniş kolda da ince kolda da 15 cm. Suyun miktarı yüksekliği değiştirmedi.',
      },
      { text: 'Bileşik kaplarda su her kolda aynı yüksekliğe çıkar; bu yüzden çaydanlığın emziği gövdesi kadar yüksek yapılır.', ok: true },
      {
        text: 'Çaydanlığın emziği kısa yapılırsa çaydanlık daha çok çay alır.',
        ok: false,
        why: 'Emzikteki su gövdedekiyle aynı yüksekliğe çıktı. Emzik gövdeden alçak olsaydı çaydanlık dolmadan çay emzikten taşardı.',
      },
    ],
    showPressure: true,
  },
];

/** Free measuring after the mission: every set-up of every station. */
export const DAILY_FREE_ROWS: LabRow<DailySetup>[] = DAILY_EXPERIMENTS.flatMap((e, i) =>
  e.rows.map((r) => ({ ...r, id: `${STATION_IDS[i]}-${r.id}`, label: `${STATIONS[STATION_IDS[i]].name}: ${r.label}` })),
);

export const DAILY_NOTES = {
  pick: 'Hangisini merak ediyorsun? Bir istasyon seç. Dördünü de inceleyince görev biter.',
  tool: 'Dijital basınç ölçer yalnızca suyun yaptığı basıncı gösterir. Bütün modellerde sıvı su (1.000 kg/m³).',
  lift: 'Kuvvet ölçer büyük pistonu iten kuvveti gösterir. Pistonların ağırlığı ve sürtünme yok sayıldı.',
  ruler: 'Su yüksekliğini cetvelle, kapların dibinden ölçüyoruz.',
};
