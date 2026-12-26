/**
 * Oyun Aşaması 8 "Tam Tur" (pure, tested in tests/model/tour.test.ts): the circulation map. The same ten stops
 * light up on the way (the small map on the screen) and are put in order by the student at the end of the
 * mission (BİY.11.2.6 "bilimsel model oluşturabilme"). No three.js here: the screen imports it.
 */

export type StopId =
  | 'sag-kulakcik'
  | 'sag-karincik'
  | 'akciger-atardamari'
  | 'akciger-kilcallari'
  | 'akciger-toplardamarlari'
  | 'sol-kulakcik'
  | 'sol-karincik'
  | 'aort'
  | 'vucut-kilcallari'
  | 'ana-toplardamarlar';

export interface Stop {
  id: StopId;
  name: string;
  /** Shown when the student taps a wrong stop while this one is the next. */
  hint: string;
  /** Place on the map (viewBox 0 0 200 260): lungs above the heart, the body below it. */
  x: number;
  y: number;
  /** Oxygen of the blood there (0 = little, 1 = much): its colour on the map. */
  oxygen: number;
}

/** The blood's way, starting in the right atrium (the start of the student's map). */
export const STOPS: Stop[] = [
  { id: 'sag-kulakcik', name: 'Sağ kulakçık', hint: 'Toplardamarlar kanı kalbin sağ üst odasına getirir.', x: 62, y: 112, oxygen: 0 },
  { id: 'sag-karincik', name: 'Sağ karıncık', hint: 'Sağ kulakçıktaki kan, kapakçıktan geçip altındaki odaya iner.', x: 62, y: 152, oxygen: 0 },
  { id: 'akciger-atardamari', name: 'Akciğer atardamarı', hint: 'Sağ karıncık kanı akciğerlere bir atardamarla gönderir.', x: 30, y: 62, oxygen: 0 },
  { id: 'akciger-kilcallari', name: 'Akciğer kılcalları', hint: 'Akciğer atardamarı kanı hava keseciklerinin çevresindeki ince damarlara götürür.', x: 100, y: 22, oxygen: 0.5 },
  { id: 'akciger-toplardamarlari', name: 'Akciğer toplardamarları', hint: 'Oksijen alan kan akciğerden kalbe toplardamarlarla döner.', x: 170, y: 62, oxygen: 1 },
  { id: 'sol-kulakcik', name: 'Sol kulakçık', hint: 'Akciğer toplardamarları kanı kalbin sol üst odasına getirir.', x: 138, y: 112, oxygen: 1 },
  { id: 'sol-karincik', name: 'Sol karıncık', hint: 'Sol kulakçıktaki kan, kapakçıktan geçip altındaki odaya iner.', x: 138, y: 152, oxygen: 1 },
  { id: 'aort', name: 'Aort', hint: 'Sol karıncık kanı vücudun en büyük atardamarıyla gönderir.', x: 170, y: 205, oxygen: 1 },
  { id: 'vucut-kilcallari', name: 'Vücut kılcalları', hint: 'Aort ve dalları kanı dokulardaki ince damarlara götürür.', x: 100, y: 240, oxygen: 0.5 },
  { id: 'ana-toplardamarlar', name: 'Ana toplardamarlar', hint: 'Dokulardan çıkan, oksijeni az kan kalbe toplardamarlarla döner.', x: 30, y: 205, oxygen: 0 },
];

export const STOP_BY_ID = Object.fromEntries(STOPS.map((s) => [s.id, s])) as Record<StopId, Stop>;

/** The order the stops are offered in (fixed, so every student and every test sees the same; never the answer). */
export const OFFERED: StopId[] = [
  'aort',
  'akciger-toplardamarlari',
  'sag-karincik',
  'vucut-kilcallari',
  'sol-kulakcik',
  'akciger-atardamari',
  'ana-toplardamarlar',
  'sol-karincik',
  'akciger-kilcallari',
];

/** The student's map: the stops put in order so far (it always starts with the right atrium). */
export function startMap(): StopId[] {
  return [STOPS[0].id];
}

export function mapDone(placed: StopId[]): boolean {
  return placed.length === STOPS.length;
}

/** The student taps a stop: right = it is added; wrong = the map stays and the next stop's hint is shown. */
export function tapStop(placed: StopId[], id: StopId): { placed: StopId[]; ok: boolean; hint: string } {
  const next = STOPS[placed.length];
  if (!next) return { placed, ok: false, hint: '' };
  if (id === next.id) return { placed: [...placed, id], ok: true, hint: '' };
  return { placed, ok: false, hint: next.hint };
}

/**
 * Where Menti is, as a stop of the map: by the heart's piece and the zone of a tube. The short valve pieces
 * between an atrium and a ventricle count as nothing (null), so the map keeps the room before them.
 */
export function stopAt(piece: string, zone: string): StopId | null {
  switch (piece) {
    case 'sag-kulakcik':
    case 'sag-karincik':
    case 'sol-kulakcik':
    case 'sol-karincik':
      return piece;
    case 'akciğer':
      return zone === 'artery' ? 'akciger-atardamari' : zone === 'lung' ? 'akciger-kilcallari' : zone === 'vein' ? 'akciger-toplardamarlari' : null;
    case 'aort':
      return zone === 'artery' ? 'aort' : zone === 'body' ? 'vucut-kilcallari' : zone === 'vein' ? 'ana-toplardamarlar' : null;
    default:
      return null;
  }
}
