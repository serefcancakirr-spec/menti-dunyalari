import { MentiArt } from '../menti/menti-art';

export function TitleScreen({ onStart, webgl }: { onStart: () => void; webgl: boolean }) {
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
          <p className="title-lead">Menti küçüldü ve mikro kapsülüyle bir kan damarının içine girdi.</p>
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
              <strong>Oyun Aşaması 1 · Teknik deneme.</strong> Henüz görev yok: damarın içinde serbestçe dolaş.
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
