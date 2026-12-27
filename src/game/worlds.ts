/**
 * The worlds of Menti Dünyaları (pure, tested in tests/model/worlds.test.ts).
 * Teacher's plan (12 Dec 2026): one world per grade (9, 10, 11) and subject (7 subjects of the MEB
 * Maarif programs) = 21 worlds, built with five reusable game types. Missions will name real MEB
 * learning outcome codes (never "MEB onaylı"). Open: 11th grade Biology "Dolaşım" (Oyun Aşaması 3–8) and
 * 9th grade Physics "Akışkanlar" (laboratory, since Oyun Aşaması 9); the others say "Yakında".
 */

export type Grade = '9' | '10' | '11';
export const GRADES: Grade[] = ['9', '10', '11'];

export type SubjectId = 'matematik' | 'fizik' | 'kimya' | 'biyoloji' | 'tarih' | 'cografya' | 'edebiyat';
export type GameTypeId = 'kesif' | 'laboratuvar' | 'bulmaca' | 'zaman' | 'hikaye';

export const GAME_TYPES: Record<GameTypeId, { name: string; note: string }> = {
  kesif: { name: 'Keşif', note: 'Menti 3B bir dünyada dolaşır ve keşfeder.' },
  laboratuvar: { name: 'Laboratuvar', note: 'Menti bir şeyi ayarlar ve ne olduğunu gözler.' },
  bulmaca: { name: 'Bulmaca ve inşa', note: 'Menti kurar, yol bulur, şekil tamamlar.' },
  zaman: { name: 'Zaman yolculuğu', note: 'Menti bir döneme gider, görev yapar, karar verir.' },
  hikaye: { name: 'Hikâye', note: 'Menti bir hikâyenin içinde okur ve seçim yapar.' },
};

/** Subjects in the order of the cards; `code` = the prefix of the subject's MEB outcome codes. */
export const SUBJECTS: { id: SubjectId; name: string; code: string; type: GameTypeId }[] = [
  { id: 'matematik', name: 'Matematik', code: 'MAT', type: 'bulmaca' },
  { id: 'fizik', name: 'Fizik', code: 'FİZ', type: 'laboratuvar' },
  { id: 'kimya', name: 'Kimya', code: 'KİM', type: 'laboratuvar' },
  { id: 'biyoloji', name: 'Biyoloji', code: 'BİY', type: 'kesif' },
  { id: 'tarih', name: 'Tarih', code: 'TAR', type: 'zaman' },
  { id: 'cografya', name: 'Coğrafya', code: 'COĞ', type: 'kesif' },
  { id: 'edebiyat', name: 'Türk Dili ve Edebiyatı', code: 'TDE', type: 'hikaye' },
];

export type WorldStatus = 'open' | 'soon';

export interface World {
  /** e.g. "11-biyoloji" (used in the address ?dunya=11-biyoloji). */
  id: string;
  grade: Grade;
  subject: SubjectId;
  subjectName: string;
  type: GameTypeId;
  status: WorldStatus;
  /** Name of the world's topic, only for worlds that exist. */
  topic?: string;
}

/** Worlds that can be entered; every other grade and subject is "Yakında". */
const OPEN: Record<string, { status: WorldStatus; topic: string }> = {
  // the circulatory system is in the 11th grade Biology program (BİY.11, dolaşım sistemi ve homeostazi)
  '11-biyoloji': { status: 'open', topic: 'Dolaşım' },
  // Oyun Aşaması 9: the pressure of solids and fluids is in the 9th grade Physics program (FİZ.9.3, Akışkanlar)
  '9-fizik': { status: 'open', topic: 'Akışkanlar' },
};

export const WORLDS: World[] = GRADES.flatMap((grade) =>
  SUBJECTS.map((s) => {
    const id = `${grade}-${s.id}`;
    const open = OPEN[id];
    return { id, grade, subject: s.id, subjectName: s.name, type: s.type, status: open ? open.status : 'soon', ...(open ? { topic: open.topic } : {}) };
  }),
);

export function worldsOf(grade: Grade): World[] {
  return WORLDS.filter((w) => w.grade === grade);
}

export function worldById(id: string): World | undefined {
  return WORLDS.find((w) => w.id === id);
}

export function canEnter(w: World): boolean {
  return w.status !== 'soon';
}

/** What the address shows: ?dunya=11-biyoloji opens that world's start screen, ?sinif=10 the worlds of a grade. */
export type Route = { screen: 'hub'; grade: Grade | null } | { screen: 'world'; world: World };

export function routeFromQuery(search: string): Route {
  const q = new URLSearchParams(search);
  const w = worldById((q.get('dunya') || '').toLowerCase());
  if (w && canEnter(w)) return { screen: 'world', world: w };
  const g = (w ? w.grade : q.get('sinif') || '') as Grade;
  return { screen: 'hub', grade: GRADES.includes(g) ? g : null };
}

export function queryOf(route: Route): string {
  if (route.screen === 'world') return `?dunya=${route.world.id}`;
  return route.grade ? `?sinif=${route.grade}` : '';
}
