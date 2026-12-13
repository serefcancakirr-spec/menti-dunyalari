import type { World } from '../game/worlds';
import { MentiArt } from '../menti/menti-art';

/** The start screen of one world (since Oyun Aşaması 3 only 11th grade Biology "Dolaşım"). */
export function WorldIntro({ world, onStart, onBack, webgl }: { world: World; onStart: () => void; onBack: () => void; webgl: boolean }) {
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
          {webgl ? (
            <button type="button" className="start" data-testid="button-start" onClick={onStart}>
              Başla
            </button>
          ) : (
            <p className="no-webgl" data-testid="no-webgl">
              Bu tarayıcı 3B çizimi (WebGL) desteklemiyor. Chrome'un güncel sürümüyle tekrar deneyin.
            </p>
          )}
          <div className="title-help">
            <p>
              <strong>Oyun Aşaması 3 · Deneme.</strong> Henüz görev yok: damarda dolaş. Görevler ("İlk Damla", "Dört Oda")
              Oyun Aşaması 4'te gelecek.
            </p>
            <ul>
              <li>Soldaki kolla yön ver, sağdaki düğmeyi basılı tutarak hızlan.</li>
              <li>Klavye: ok tuşları veya W A S D, hızlanmak için boşluk tuşu.</li>
              <li>Sağ üstteki "Akıcılık" sayısı, oyunun bu cihazda ne kadar akıcı çalıştığını gösterir.</li>
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
