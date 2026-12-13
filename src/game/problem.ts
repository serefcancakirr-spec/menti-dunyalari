/**
 * What to tell the player when the 3D part stops (pure, tested in tests/model/problem.test.ts).
 * Before Oyun Aşaması 3 an error left an empty screen while the sound went on (seen on the teacher's
 * tablet on 12 Dec 2026: the browser still had parts of the old version).
 */

export type ProblemKind = 'update' | 'lost' | 'error';

export interface Problem {
  kind: ProblemKind;
  title: string;
  text: string;
  /** Short technical detail for the teacher to pass on (empty for "lost"). */
  detail: string;
}

/** The game file could not be loaded: usually the browser still remembers the old version. */
const UPDATE = /dynamically imported module|importing a module script failed|error loading dynamically|loading chunk|failed to fetch/i;

export function problemOf(kind: 'lost'): Problem;
export function problemOf(kind: 'error', message: string): Problem;
export function problemOf(kind: 'lost' | 'error', message = ''): Problem {
  const detail = message.replace(/\s+/g, ' ').trim().slice(0, 160);
  if (kind === 'lost') {
    return {
      kind: 'lost',
      title: 'Görüntü durdu',
      text: 'Tabletin ekran kartı 3B görüntüyü durdurdu. Bu bazen çok yük olunca olur. Düşük kalitede yeniden deneyebilirsin.',
      detail: '',
    };
  }
  if (UPDATE.test(detail)) {
    return {
      kind: 'update',
      title: 'Yeni sürüm var',
      text: 'Oyunun yeni bir sürümü yayınlandı, tarayıcı eskisini hatırlıyor. Sayfayı yenileyince düzelir.',
      detail,
    };
  }
  return {
    kind: 'error',
    title: 'Bir sorun oldu',
    text: 'Oyunun 3B bölümü çalışırken bir hata oldu. Düşük kalitede yeniden deneyebilirsin. Olmazsa aşağıdaki yazıyı öğretmenine ilet.',
    detail: detail || 'Bilinmeyen hata',
  };
}
