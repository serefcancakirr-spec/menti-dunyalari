import type { LookId, MentiForm } from '../game/looks';
import { MentiArt } from '../menti/menti-art';
import { SamplePicker } from './SamplePicker';

export function TitleScreen({
  onStart,
  webgl,
  look,
  menti,
  onLook,
  onMenti,
}: {
  onStart: () => void;
  webgl: boolean;
  look: LookId;
  menti: MentiForm;
  onLook: (l: LookId) => void;
  onMenti: (m: MentiForm) => void;
}) {
  return (
    <main className="title" data-testid="title-screen">
      <div className="title-glow" aria-hidden="true" />
      <div className="title-inner">
        <div className="title-menti">
          <MentiArt pose="wave" title="Menti" />
        </div>
        <div className="title-text">
          <p className="title-kicker">Biyoloji · Mikro Dünya</p>
          <h1>Menti Dünyaları</h1>
          <p className="title-lead">Menti küçüldü ve bir kan damarının içine girdi.</p>
          {webgl && <SamplePicker look={look} menti={menti} onLook={onLook} onMenti={onMenti} />}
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
              <strong>Oyun Aşaması 2 · Görsel örnekler.</strong> Henüz görev yok: bir görünüm ve bir Menti seç, damarda
              dolaş. Oyun sırasında Duraklat'a basıp örneği değiştirebilirsin.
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
