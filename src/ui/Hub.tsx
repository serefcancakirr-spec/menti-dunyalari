/**
 * "Menti Dünyaları" start screen (Oyun Aşaması 3): choose a grade, then a subject's world.
 * Worlds that are not built yet say "Yakında" and cannot be tapped. The chosen grade is not saved: it lives
 * in the address (?sinif=11), so the browser's back button returns to it. Open worlds show how many of
 * their missions are finished (read from the saved progress, Oyun Aşaması 4).
 */

import { MISSIONS } from '../game/mission';
import { missionKey, type Progress } from '../game/progress';
import { GAME_TYPES, GRADES, worldsOf, canEnter, type Grade, type World } from '../game/worlds';
import { MentiArt } from '../menti/menti-art';

function statusOf(world: World, progress: Progress): string {
  if (world.status === 'soon') return 'Yakında';
  const ms = MISSIONS.filter((m) => m.world === world.id);
  const done = ms.filter((m) => progress.missions[missionKey(m.world, m.id)]).length;
  return `${ms.length} görev · ${done} tamamlandı`;
}

function WorldCard({ world, onOpen, progress }: { world: World; onOpen: (w: World) => void; progress: Progress }) {
  const type = GAME_TYPES[world.type];
  const inner = (
    <>
      <span className={`world-type type-${world.type}`}>{type.name}</span>
      <span className="world-subject">{world.subjectName}</span>
      {world.topic && <span className="world-topic">{world.topic}</span>}
      <span className="world-status">{statusOf(world, progress)}</span>
    </>
  );
  if (canEnter(world)) {
    return (
      <li>
        <button type="button" className="world is-open" data-testid={`world-${world.id}`} onClick={() => onOpen(world)}>
          {inner}
        </button>
      </li>
    );
  }
  return (
    <li>
      <div className="world is-soon" data-testid={`world-${world.id}`} aria-disabled="true">
        {inner}
      </div>
    </li>
  );
}

export function Hub({ grade, onGrade, onOpen, progress }: { grade: Grade | null; onGrade: (g: Grade) => void; onOpen: (w: World) => void; progress: Progress }) {
  return (
    <main className="hub" data-testid="hub-screen">
      <header className="hub-head">
        <div className="hub-menti">
          <MentiArt pose="wave" title="Menti" />
        </div>
        <div>
          <h1>Menti Dünyaları</h1>
          <p className="hub-lead">Sınıfını ve dersini seç, Menti ile o dersin dünyasına gir.</p>
        </div>
      </header>

      <section aria-labelledby="grade-title">
        <h2 id="grade-title" className="hub-step">
          1. Sınıfını seç
        </h2>
        <div className="grades" role="group" aria-label="Sınıf">
          {GRADES.map((g) => (
            <button
              key={g}
              type="button"
              data-testid={`button-grade-${g}`}
              aria-pressed={grade === g}
              className={grade === g ? 'is-on' : ''}
              onClick={() => onGrade(g)}
            >
              {g}. sınıf
            </button>
          ))}
        </div>
      </section>

      {grade ? (
        <section aria-labelledby="world-title">
          <h2 id="world-title" className="hub-step">
            2. Dersini seç
          </h2>
          <ul className="worlds" data-testid="worlds">
            {worldsOf(grade).map((w) => (
              <WorldCard key={w.id} world={w} onOpen={onOpen} progress={progress} />
            ))}
          </ul>
        </section>
      ) : (
        <p className="hub-hint" data-testid="hub-hint">
          Bir sınıf seçince o sınıfın 7 ders dünyası görünür.
        </p>
      )}

      <p className="hub-note" data-testid="hub-note">
        <strong>Oyun Aşaması 15.</strong> Açık dünyalar: 11. sınıf Biyoloji "Dolaşım" (görevleri "İlk Damla", "Dört Oda", "Nefes Teslimatı", "Kas Acil Durumu" ve "Tam Tur") ve 9. sınıf Fizik "Akışkanlar" laboratuvarı (görevleri "Batmayan Ayakkabı", "Derinlik", "Baraj ve Su Kulesi", "Açık Hava Basıncı", "Kaldırma Kuvveti", "Arşimet İlkesi" ve "Bernoulli İlkesi"). Diğer dünyalar sırayla eklenecek.
      </p>
    </main>
  );
}
