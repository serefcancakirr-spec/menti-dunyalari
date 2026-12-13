/**
 * Missions (pure, tested in tests/model/mission.test.ts). Oyun Aşaması 4: the first mission of the
 * 11th grade Biology world, "İlk Damla": Menti scans the four parts of blood. Every scan adds a card
 * to "Menti Arşivi". Card texts were approved by the teacher (13 Dec 2026); a Biology teacher's check
 * is welcome. Outcome code from the official MEB list (tymm.meb.gov.tr, 11. sınıf Biyoloji frame plan).
 * Never write "MEB onaylı".
 */

/** What can be scanned: a cell type in the vessel, or the liquid itself. */
export type TargetKind = 'red' | 'white' | 'platelet' | 'plasma';
export type CardId = 'alyuvar' | 'akyuvar' | 'trombosit' | 'plazma';

export interface ArchiveCard {
  id: CardId;
  kind: TargetKind;
  name: string;
  text: string;
}

export const CARDS: Record<CardId, ArchiveCard> = {
  alyuvar: {
    id: 'alyuvar',
    kind: 'red',
    name: 'Alyuvar',
    text: 'Ortası iki yandan çukur bir disktir; bu şekil yüzeyini genişletir. Memelilerde çekirdeği yoktur. İçindeki hemoglobin oksijeni akciğerden dokulara taşır.',
  },
  akyuvar: {
    id: 'akyuvar',
    kind: 'white',
    name: 'Akyuvar',
    text: 'Çekirdeklidir. Vücudu mikroplara karşı savunur. Gerekince damar duvarından çıkıp dokuya geçebilir.',
  },
  trombosit: {
    id: 'trombosit',
    kind: 'platelet',
    name: 'Trombosit',
    text: 'Tam bir hücre değil, hücre parçasıdır. Damar yaralanınca bir araya gelir ve kanın pıhtılaşmasına yardım eder.',
  },
  plazma: {
    id: 'plazma',
    kind: 'plasma',
    name: 'Plazma',
    text: 'Kanın sıvı kısmıdır, büyük bölümü sudur. Besinleri, hormonları, atıkları ve ısıyı taşır.',
  },
};

export interface MissionStep {
  card: CardId;
  task: string;
  hint: string;
}

export interface Mission {
  id: string;
  world: string;
  number: number;
  name: string;
  question: string;
  outcome: { code: string; text: string };
  steps: MissionStep[];
  summary: string;
}

export const ILK_DAMLA: Mission = {
  id: 'ilk-damla',
  world: '11-biyoloji',
  number: 1,
  name: 'İlk Damla',
  question: 'Kanın içinde ne var?',
  outcome: { code: 'BİY.11.2.6', text: 'Dolaşım sistemi ve homeostazi arasındaki ilişki ile ilgili bilimsel model oluşturabilme' },
  steps: [
    { card: 'alyuvar', task: 'Bir alyuvar tara', hint: 'Kırmızı disklere yaklaş, halkalı olanın yanında "Tara"yı basılı tut.' },
    { card: 'akyuvar', task: 'Bir akyuvar bul ve tara', hint: 'Akyuvarlar duvara yakın, yavaş yüzen beyaz ve pürüzlü hücrelerdir. Halkayı izle.' },
    { card: 'trombosit', task: 'Bir trombosit bul ve tara', hint: 'Trombositler küçük, açık sarı parçacıklardır. Halkalı olana yaklaş.' },
    { card: 'plazma', task: 'Plazmayı tara', hint: 'Plazma, her şeyin içinde yüzdüğü sıvıdır. Her yerde "Tara"yı basılı tutabilirsin.' },
  ],
  summary:
    'Kan; oksijeni, besinleri ve ısıyı her hücreye taşır, mikroplara karşı savunur, yarayı kapatır. Böylece vücudun iç dengesi (homeostazi) korunur.',
};

/** The world's missions in order (Oyun Aşaması 5 adds "Dört Oda"). */
export const MISSIONS: Mission[] = [ILK_DAMLA];
export const NEXT_MISSION_NOTE = 'Sıradaki görev: Dört Oda (yakında)';

/** Seconds of holding "Tara" to finish a scan, distance (scene units) at which a target can be scanned. */
export const SCAN_SECONDS = 1.5;
export const SCAN_RANGE = 3.2;
/** A target is marked with a ring from this far ahead. */
export const MARK_AHEAD = 32;
export const MARK_BEHIND = 2;

/** Scan progress 0–1: fills while held near a target, empties quickly when let go or out of range. */
export function scanProgress(p: number, active: boolean, dt: number): number {
  const step = Math.min(Math.max(dt, 0), 0.25);
  return active ? Math.min(1, p + step / SCAN_SECONDS) : Math.max(0, p - step * 2);
}

/**
 * Can a cell `along` units ahead (+) or behind (−) the capsule, (dx, dy) across, be the marked target?
 * Returns its distance to the capsule, or null when it is too far ahead or already behind.
 */
export function targetDistance(along: number, dx: number, dy: number): number | null {
  if (along < -MARK_BEHIND || along > MARK_AHEAD) return null;
  return Math.hypot(along, dx, dy);
}

/** The first step whose card is not yet in the archive; all found = replay from the start. */
export function firstStep(m: Mission, found: (id: CardId) => boolean): number {
  const i = m.steps.findIndex((s) => !found(s.card));
  return i < 0 ? 0 : i;
}

export function kindOfStep(m: Mission, step: number): TargetKind | null {
  const s = m.steps[step];
  return s ? CARDS[s.card].kind : null;
}
