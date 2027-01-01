import { useState } from 'react';
import { MISSIONS, type CardId, type Mission } from '../game/mission';
import { missionKey, type Progress } from '../game/progress';
import type { World } from '../game/worlds';
import { MentiArt } from '../menti/menti-art';
import { ArchiveList } from './MissionUI';

function MissionCard({ mission, progress, webgl, onStart }: { mission: Mission; progress: Progress; webgl: boolean; onStart: (m: Mission) => void }) {
  const found = (id: CardId) => !!progress.archive[id];
  const count = mission.steps.filter((s) => found(s.card)).length;
  const done = !!progress.missions[missionKey(mission.world, mission.id)];
  const status = done ? 'Tamamlandı' : count > 0 ? `${count}/${mission.steps.length} kart bulundu` : 'Yeni görev';
  return (
    <section className="mission-card" data-testid={`mission-${mission.id}`} aria-labelledby={`mission-title-${mission.id}`}>
      <p className="card-kicker">
        Görev {mission.number} · <span data-testid="mission-status">{status}</span>
      </p>
      <h2 id={`mission-title-${mission.id}`}>
        {mission.name}: {mission.question}
      </h2>
      <p className="mission-lead">{mission.lead}</p>
      <p className="outcome" data-testid="mission-outcome">
        Öğrenme çıktısı: {mission.outcome.code}
      </p>
      {webgl && (
        <button type="button" className="start" data-testid="button-start" onClick={() => onStart(mission)}>
          {done ? 'Görevi yeniden oyna' : count > 0 ? 'Göreve devam et' : 'Başla'}
        </button>
      )}
      <details className="intro-archive" data-testid="intro-archive">
        <summary>
          Menti Arşivi · {count}/{mission.steps.length}
        </summary>
        <ArchiveList mission={mission} found={found} />
      </details>
    </section>
  );
}

/** The start screen of one world (11th grade Biology "Dolaşım"): its missions, Menti Arşivi, erasing progress. */
export function WorldIntro({
  world,
  onStart,
  onBack,
  webgl,
  progress,
  readable,
  onErase,
}: {
  world: World;
  onStart: (m: Mission) => void;
  onBack: () => void;
  webgl: boolean;
  progress: Progress;
  readable: boolean;
  onErase: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const missions = MISSIONS.filter((m) => m.world === world.id);
  const lab = world.type === 'laboratuvar';
  const anything = Object.keys(progress.archive).length > 0 || Object.keys(progress.missions).length > 0 || !readable;
  return (
    <main className={lab ? 'title is-lab' : 'title'} data-testid="title-screen" data-world={world.id}>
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
            {world.grade}. sınıf · {world.subjectName} · {lab ? 'Laboratuvar' : 'Mikro Dünya'}
          </p>
          <h1>{world.topic}</h1>
          <p className="title-lead">
            {lab ? 'Menti laboratuvar önlüğünü giydi. Deneyleri sırayla yap: önce tahmin et, sonra ölç, sonra sonuç çıkar.' : 'Menti küçüldü ve kanın içine girdi. Görevleri sırayla oyna.'}
          </p>

          {!webgl && (
            <p className="no-webgl" data-testid="no-webgl">
              Bu tarayıcı 3B çizimi (WebGL) desteklemiyor. Chrome'un güncel sürümüyle tekrar deneyin.
            </p>
          )}
          <div className="missions">
            {missions.map((m) => (
              <MissionCard key={m.id} mission={m} progress={progress} webgl={webgl} onStart={onStart} />
            ))}
          </div>

          {lab ? (
            <div className="title-help">
              <p>
                <strong>Oyun Aşaması 15.</strong> Görev 1'de bir bloğu kuma farklı yüzleriyle koy, üstüne ağırlık ekle, bir çiviyle
                karşılaştır ve basıncın neye bağlı olduğunu bul. Görev 2'de dijital basınç ölçeri farklı sıvılara ve derinliklere
                indir, sıvı basıncının neye bağlı olduğunu bul. Görev 3'te dört istasyondan merak ettiğini seç: su kulesi, baraj,
                hidrolik kaldıraç ve bileşik kaplar; bulduğun bilgilerden doğru olanı ölçerek seç. Görev 4'te Torricelli deneyini yap,
                barometreyi dağın zirvesine taşı, su ile havayı karşılaştır ve rüzgârın nasıl oluştuğunu bul. Görev 5'te önce deneyini
                tasarla, sonra bloğu dinamometreye asıp sıvılara batır ve kaldırma kuvvetinin neye bağlı olduğunu bul. Görev 6'da önce
                hipotezini kur; taşırma kabıyla Arşimet ilkesini bul ve kralın tacının saf altın olup olmadığını anla. Görev 7'de tahmin et,
                gözle ve açıkla: bahçe hortumu, daralan boru, iki kâğıt ve rüzgârlı çatıyla Bernoulli ilkesini bul. Her deney Menti Arşivi'ne
                kart ekler.
              </p>
              <ul>
                <li>Önce tahminini seç. Sonra bir düzenek seç ve "Ölç"e dokun; sonuç deney defterine yazılır.</li>
                <li>Tahminin tutmazsa bir şey kaybetmezsin: bilim insanları da tahminlerini ölçerek sınar.</li>
                <li>Yanlış sonucu seçersen Menti nedenini açıklar; yeniden seçebilirsin.</li>
              </ul>
            </div>
          ) : (
          <div className="title-help">
            <p>
              <strong>Oyun Aşaması 8.</strong> Görev 1'de Menti'yi hücrelere yaklaştır ve "Tara"yı basılı tut. Görev 2'de kalbin
              odalarında tabelalara bak ve kanın doğru yolunu bul. Görev 3'te akciğerdeki hava keseciklerinin yanında "Yükle"yi,
              Görev 4'te bacak kasındaki kas liflerinin yanında "Bırak"ı basılı tut. Görev 5'te tabela yok: kanın bütün yolunu
              kendin bul, sonunda dolaşım haritasını kur. Her görev Menti Arşivi'ne kart ekler.
            </p>
            <ul>
              <li>Soldaki kolla yön ver. Sağda "Hızlan" ile hızlan; gerekince "Tara"yı, "Yükle"yi veya "Bırak"ı basılı tut.</li>
              <li>Klavye: ok tuşları veya W A S D, tarama için E, yükleme ve bırakma için R, hızlanmak için boşluk tuşu.</li>
              <li>Sağ üstteki "Akıcılık" sayısı, oyunun bu cihazda ne kadar akıcı çalıştığını gösterir.</li>
            </ul>
          </div>
          )}

          <div className="erase" data-testid="erase">
            {!readable && (
              <p className="erase-note" data-testid="progress-unreadable">
                Bu tablette kayıtlı ilerleme okunamadı. Üzerine yazılmıyor; silersen görevler baştan başlar.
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
