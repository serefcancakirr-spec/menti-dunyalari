import { useState } from 'react';
import type { CardId, Mission } from '../game/mission';
import type { World } from '../game/worlds';
import { MentiArt } from '../menti/menti-art';
import { ArchiveList } from './MissionUI';

/** The start screen of one world (11th grade Biology "Dolaşım"): its mission, Menti Arşivi, erasing progress. */
export function WorldIntro({
  world,
  onStart,
  onBack,
  webgl,
  mission,
  found,
  done,
  readable,
  onErase,
}: {
  world: World;
  onStart: () => void;
  onBack: () => void;
  webgl: boolean;
  mission: Mission;
  found: (id: CardId) => boolean;
  done: boolean;
  readable: boolean;
  onErase: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const count = mission.steps.filter((s) => found(s.card)).length;
  const anything = count > 0 || done || !readable;
  const status = done ? 'Tamamlandı' : count > 0 ? `${count}/${mission.steps.length} kart bulundu` : 'Yeni görev';
  return (
    <main className="title" data-testid="title-screen" data-world={world.id}>
      <div className="title-glow" aria-hidden="true" />
      <button type="button" className="back" data-testid="button-worlds" onClick={onBack}>
        ← Dünyalar
      </button>
      <div className="title-inner">
        <div className="title-menti">
          <MentiArt pose="wave" title="Menti" />
        </div>
        <div className="title-text">
          <p className="title-kicker" data-testid="world-kicker">
            {world.grade}. sınıf · {world.subjectName} · Mikro Dünya
          </p>
          <h1>{world.topic}</h1>
          <p className="title-lead">Menti küçüldü ve bir kan damarının içine girdi.</p>

          <section className="mission-card" data-testid="mission-card" aria-labelledby="mission-title">
            <p className="card-kicker">
              Görev {mission.number} · <span data-testid="mission-status">{status}</span>
            </p>
            <h2 id="mission-title">
              {mission.name}: {mission.question}
            </h2>
            <p className="outcome" data-testid="mission-outcome">
              Öğrenme çıktısı: {mission.outcome.code}
            </p>
          </section>

          {webgl ? (
            <button type="button" className="start" data-testid="button-start" onClick={onStart}>
              {done ? 'Görevi yeniden oyna' : count > 0 ? 'Göreve devam et' : 'Başla'}
            </button>
          ) : (
            <p className="no-webgl" data-testid="no-webgl">
              Bu tarayıcı 3B çizimi (WebGL) desteklemiyor. Chrome'un güncel sürümüyle tekrar deneyin.
            </p>
          )}

          <div className="title-help">
            <p>
              <strong>Oyun Aşaması 4 · İlk görev.</strong> Menti'yi hücrelere yaklaştır ve "Tara" düğmesini basılı tut. Her tarama
              Menti Arşivi'ne bir kart ekler.
            </p>
            <ul>
              <li>Soldaki kolla yön ver. Sağda "Tara"yı basılı tut, "Hızlan" ile hızlan.</li>
              <li>Klavye: ok tuşları veya W A S D, tarama için E, hızlanmak için boşluk tuşu.</li>
              <li>Sağ üstteki "Akıcılık" sayısı, oyunun bu cihazda ne kadar akıcı çalıştığını gösterir.</li>
            </ul>
          </div>

          <details className="intro-archive" data-testid="intro-archive">
            <summary>
              Menti Arşivi · {count}/{mission.steps.length}
            </summary>
            <ArchiveList mission={mission} found={found} />
          </details>

          <div className="erase" data-testid="erase">
            {!readable && (
              <p className="erase-note" data-testid="progress-unreadable">
                Bu tablette kayıtlı ilerleme okunamadı. Üzerine yazılmıyor; silersen görev baştan başlar.
              </p>
            )}
            <p className="erase-note">İlerlemen yalnızca bu tablette saklanır.</p>
            {anything &&
              (asking ? (
                <div className="erase-ask" role="group" aria-label="İlerlemeyi silme onayı">
                  <span>Bu tabletteki bütün ilerleme silinsin mi?</span>
                  <button
                    type="button"
                    className="secondary danger"
                    data-testid="button-erase-yes"
                    onClick={() => {
                      onErase();
                      setAsking(false);
                    }}
                  >
                    Evet, sil
                  </button>
                  <button type="button" className="secondary" data-testid="button-erase-no" onClick={() => setAsking(false)}>
                    Vazgeç
                  </button>
                </div>
              ) : (
                <button type="button" className="secondary" data-testid="button-erase" onClick={() => setAsking(true)}>
                  İlerlememi sil
                </button>
              ))}
          </div>
        </div>
      </div>
    </main>
  );
}
