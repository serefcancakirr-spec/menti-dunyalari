/**
 * Oyun Aşaması 9: the laboratory of the 9th grade Physics world "Akışkanlar" (pure, tested in tests/model/lab.test.ts).
 * Teacher's choices (27 Dec 2026): one bright school laboratory for every experiment, and every experiment goes
 * "Tahmin et → Ölç → Sonuç". Mission 1 "Batmayan Ayakkabı" (FİZ.9.3.1): a block on sand, the classic textbook
 * experiment. Forces and pressures are real (g = 10 N/kg, as at school); how deep the sand gives way is a simple model
 * (proportional to the pressure) and the screen says so. Never write "MEB onaylı".
 */

export type FaceId = 'genis' | 'yan' | 'dar';

/** A 20 cm × 10 cm × 5 cm block of 2 kg, standing on one of its faces (the face that touches the sand). */
export const FACES: Record<FaceId, { name: string; area: number; size: [number, number, number] }> = {
  // size = [width, height, depth] in cm as it stands on the sand
  genis: { name: 'Geniş yüz', area: 200, size: [20, 5, 10] },
  yan: { name: 'Yan yüz', area: 100, size: [20, 10, 5] },
  dar: { name: 'Dar yüz', area: 50, size: [10, 20, 5] },
};
export const FACE_IDS: FaceId[] = ['genis', 'yan', 'dar'];

export const G = 10;
/** The block: 2 kg = 20 N. Every extra weight disc on top: 2 kg = 20 N. */
export const BLOCK_WEIGHT = 20;
export const EXTRA_WEIGHT = 20;
/** The nail: with the small weight on its head 0.2 kg = 2 N; its tip touches the sand with about 1 mm² = 0.01 cm². */
export const NAIL_WEIGHT = 2;
export const NAIL_AREA = 0.01;
/** How deep the nail can go (its length). */
export const NAIL_LENGTH = 50;
/** The model: 3 mm for every 1000 Pa, never deeper than the tray's sand (60 mm). */
export const MM_PER_KPA = 3;
export const SAND_DEPTH = 60;

export type Setup = { object: 'blok'; face: FaceId; extra: 0 | 1 | 2 } | { object: 'civi' };

export function forceOf(s: Setup): number {
  return s.object === 'civi' ? NAIL_WEIGHT : BLOCK_WEIGHT + s.extra * EXTRA_WEIGHT;
}
/** Area that touches the sand, in cm². */
export function areaOf(s: Setup): number {
  return s.object === 'civi' ? NAIL_AREA : FACES[s.face].area;
}
/** P = F / A in pascal (N/m²); the area is turned from cm² into m² (1 m² = 10 000 cm²). */
export function pressureOf(s: Setup): number {
  return Math.round((forceOf(s) / (areaOf(s) / 10000)) * 1000) / 1000;
}
/** How deep it sinks into the sand, in mm (the model). */
export function sinkOf(s: Setup): number {
  const mm = (pressureOf(s) / 1000) * MM_PER_KPA;
  const most = s.object === 'civi' ? NAIL_LENGTH : SAND_DEPTH;
  return Math.round(Math.min(mm, most) * 10) / 10;
}
/** "1.000 Pa", "2.000.000 Pa" (Turkish thousands with dots). */
export function pa(n: number): string {
  return `${Math.round(n).toLocaleString('tr-TR')} Pa`;
}
/** ["200 cm²", "0,02 m²"] */
export function areaParts(s: Setup): [string, string] {
  const cm2 = areaOf(s);
  const m2 = cm2 / 10000;
  return [`${cm2.toLocaleString('tr-TR')} cm²`, `${m2.toLocaleString('tr-TR', { maximumFractionDigits: 6 })} m²`];
}
export function sinkText(s: Setup): string {
  const mm = sinkOf(s);
  if (s.object === 'civi' && mm >= NAIL_LENGTH) return `${NAIL_LENGTH} mm (tamamen battı)`;
  return `${mm.toLocaleString('tr-TR')} mm`;
}

/** One set-up of an experiment (`S`: a block or the nail in mission 1, a liquid in mission 2). */
export interface LabRow<S = Setup> {
  id: string;
  /** what the button calls it */
  label: string;
  /** what the notebook calls it */
  short: string;
  setup: S;
}
export interface Conclusion {
  text: string;
  ok: boolean;
  /** why a wrong conclusion does not fit the measurements */
  why?: string;
}
export interface Experiment<S = Setup> {
  question: string;
  predictions: string[];
  /** the prediction the measurements will agree with */
  right: number;
  rows: LabRow<S>[];
  conclude: string;
  conclusions: Conclusion[];
  /** the notebook shows the pressure column (after the third experiment found P = F / A) */
  showPressure: boolean;
  /** Kaldırma Kuvveti (Oyun Aşaması 13, teacher's choice A): first the student chooses the fair test, only one thing changes */
  design?: { question: string; options: Conclusion[] };
  /** Arşimet İlkesi (Oyun Aşaması 14, teacher's choice A): the prediction is called "Hipotez kur" */
  hypothesis?: boolean;
  /** Bernoulli İlkesi (Oyun Aşaması 15, teacher's choice A): "Tahmin et → Gözle → Açıkla" in place of "Ölç" and "Sonuç" */
  observe?: boolean;
}

const blok = (face: FaceId, extra: 0 | 1 | 2 = 0): Setup => ({ object: 'blok', face, extra });
const weights = (n: number) => (n === 0 ? 'ek ağırlık yok' : `${n} ek ağırlık`);

/** The four experiments of "Batmayan Ayakkabı", one per step (and archive card). */
export const BATMAYAN_EXPERIMENTS: Experiment[] = [
  {
    question: 'Aynı blok kuma hangi yüzüyle konursa en çok batar?',
    predictions: ['En geniş yüzüyle', 'En dar yüzüyle', 'Hepsinde aynı batar'],
    right: 1,
    rows: FACE_IDS.map((f) => ({ id: f, label: `${FACES[f].name} (${FACES[f].area} cm²)`, short: FACES[f].name, setup: blok(f) })),
    conclude: 'Deney defterine bak. Hangi sonuç ölçümlerle uyuşuyor?',
    conclusions: [
      {
        text: 'Blok dik durunca daha ağır olur, bu yüzden daha çok batar.',
        ok: false,
        why: 'Bloğun ağırlığı her yüzünde 20 N; defterdeki kuvvet sütunu hiç değişmedi. Değişen yalnızca kuma değen yüzeyin alanı.',
      },
      { text: 'Ağırlık aynıyken yüzey alanı küçüldükçe blok daha çok batar.', ok: true },
      {
        text: 'Batma yalnızca ağırlığa bağlıdır, yüzeyin büyüklüğü önemli değildir.',
        ok: false,
        why: 'Ağırlık hep 20 N idi ama batma 3 mm ile 12 mm arasında değişti. Demek ki yüzey alanı da önemli.',
      },
    ],
    showPressure: false,
  },
  {
    question: 'Blok geniş yüzünde dururken üstüne ağırlık eklersek kuma batması nasıl değişir?',
    predictions: ['Daha çok batar', 'Daha az batar', 'Değişmez'],
    right: 0,
    rows: ([0, 1, 2] as const).map((n) => ({
      id: `ek${n}`,
      label: `Geniş yüz, ${weights(n)} (${BLOCK_WEIGHT + n * EXTRA_WEIGHT} N)`,
      short: n === 0 ? 'Ek ağırlık yok' : `${n} ek ağırlık`,
      setup: blok('genis', n),
    })),
    conclude: 'Deney defterine bak. Hangi sonuç ölçümlerle uyuşuyor?',
    conclusions: [
      {
        text: 'Ağırlık eklenince kuma değen yüzey de büyür, bu yüzden batma değişmez.',
        ok: false,
        why: 'Blok hep geniş yüzünde durdu; yüzey alanı 200 cm² olarak kaldı ama batma arttı.',
      },
      {
        text: 'Ağırlık iki katına çıkınca batma yarıya iner.',
        ok: false,
        why: 'Defterine bak: 20 N ile 3 mm, 40 N ile 6 mm. Ağırlık iki katına çıkınca batma da iki katına çıktı.',
      },
      { text: 'Yüzey alanı aynıyken kuvvet (ağırlık) arttıkça blok daha çok batar.', ok: true },
    ],
    showPressure: false,
  },
  {
    question: 'A: blok geniş yüzünde, üstünde 2 ek ağırlık (toplam 60 N). B: blok dar yüzünde, ek ağırlık yok (20 N). Hangisi kuma daha çok batar?',
    predictions: ['A, çünkü daha ağır', 'B, çünkü kuma değen yüzeyi daha küçük', 'İkisi aynı batar'],
    right: 1,
    rows: [
      { id: 'a', label: 'A: geniş yüz, 2 ek ağırlık (60 N)', short: 'A', setup: blok('genis', 2) },
      { id: 'b', label: 'B: dar yüz, ek ağırlık yok (20 N)', short: 'B', setup: blok('dar') },
    ],
    conclude: 'A üç kat ağır ama B daha çok battı. Batmayı ne belirliyor?',
    conclusions: [
      { text: 'Kuvvetin yüzey alanına bölümü: P = F / A. B için bu değer daha büyük.', ok: true },
      {
        text: 'Yalnızca kuvvet: P = F.',
        ok: false,
        why: 'A üç kat ağırdı (60 N) ama B daha çok battı. Yalnızca kuvvete bakmak yetmez.',
      },
      {
        text: 'Kuvvet ile yüzey alanının çarpımı: P = F × A.',
        ok: false,
        why: 'Bu hesapla A için 60 × 200 = 12.000, B için 20 × 50 = 1.000 çıkar; A çok daha fazla batmalıydı. Ölçüm tersini gösterdi.',
      },
    ],
    showPressure: false,
  },
  {
    question: 'Çivinin üstündeki küçük ağırlıkla birlikte ağırlığı yalnızca 2 N, bloğunki 60 N. Hangisi kuma daha çok batar?',
    predictions: ['Blok, çünkü çok daha ağır', 'Çivi, çünkü ucu çok küçük', 'İkisi de batmaz'],
    right: 1,
    rows: [
      { id: 'blok', label: 'Blok: geniş yüz, 2 ek ağırlık (60 N)', short: 'Blok', setup: blok('genis', 2) },
      { id: 'civi', label: 'Çivi: ucu 1 mm², küçük ağırlıkla (2 N)', short: 'Çivi', setup: { object: 'civi' } },
    ],
    conclude: 'Çivi otuz kat hafif ama tamamen battı. Hangi sonuç ölçümlerle uyuşuyor?',
    conclusions: [
      {
        text: 'Hafif cisimler her zaman ağır cisimlerden daha çok batar.',
        ok: false,
        why: 'Hayır: 2. deneyde aynı yüzeyde ağırlık artınca batma arttı. Çiviyi farklı kılan hafifliği değil, ucunun çok küçük alanı.',
      },
      { text: 'Yüzey alanı çok küçükse küçük bir kuvvet bile çok büyük basınç oluşturur.', ok: true },
      {
        text: 'Çivi sivri olduğu için onda basınç oluşmaz, kumu yalnızca keser.',
        ok: false,
        why: 'Çivinin ucunda da basınç var: 2 N ÷ 0,000001 m² = 2.000.000 Pa. Bu, bloğun basıncından çok daha büyük.',
      },
    ],
    showPressure: true,
  },
];

/** Free measuring after the mission: every face with 0–2 weights, and the nail. */
export const FREE_ROWS: LabRow[] = [
  ...FACE_IDS.flatMap((f) =>
    ([0, 1, 2] as const).map((n) => ({ id: `${f}-${n}`, label: `${FACES[f].name}, ${weights(n)}`, short: `${FACES[f].name}, ${n} ek`, setup: blok(f, n) })),
  ),
  { id: 'civi', label: 'Çivi', short: 'Çivi', setup: { object: 'civi' } },
];

export type LabPhase = 'design' | 'predict' | 'measure' | 'conclude' | 'solved';

/** Phase of an experiment from what the student has done (pure, so the test can check it). */
export function labPhase<S>(e: Experiment<S>, predicted: number | null, measured: string[], solved: boolean, designed = true): LabPhase {
  if (solved) return 'solved';
  if (e.design && !designed) return 'design';
  if (predicted === null) return 'predict';
  if (e.rows.some((r) => !measured.includes(r.id))) return 'measure';
  return 'conclude';
}

export const LAB_NOTES = {
  predict: 'Önce tahmin et: sence ne olur?',
  measure: 'Şimdi ölç. Bir düzenek seç ve "Ölç"e dokun. Her ölçüm deney defterine yazılır.',
  left: (n: number) => (n === 1 ? 'Bir ölçüm kaldı. Öteki düzeneği seç.' : `${n} ölçüm kaldı. Sıradaki düzeneği seç.`),
  agree: 'Tahminin ölçümle uyuştu!',
  differ: 'Ölçüm tahmininden farklı çıktı. Sorun değil: bilim insanları da tahminlerini ölçerek sınar.',
  right: 'Evet! Bu sonuç ölçümlerle uyuşuyor.',
  free: 'Bütün deneyler tamam. Düzenekleri istediğin gibi deneyebilirsin.',
  model: 'Batma derinliği basit bir modelle çizilir: basınçla doğru orantılıdır (her 1.000 Pa için 3 mm).',
};
