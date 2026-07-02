import { useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import * as api from '../api/client';
import type { ApiError, PublicFileInfo } from '../api/client';
import Alert from '../components/Alert';
import { formatBytes, formatDate } from '../utils/format';

export default function DownloadPage() {
  const { token = '' } = useParams();
  const [info, setInfo] = useState<PublicFileInfo | null>(null);
  const [loadError, setLoadError] = useState('');
  const [password, setPassword] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [dlError, setDlError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .getDownloadInfo(token)
      .then((data) => active && setInfo(data))
      .catch((err: ApiError) => {
        if (!active) return;
        setLoadError(
          err.status === 410
            ? 'Ce lien de téléchargement a expiré.'
            : err.status === 404
              ? "Ce lien est invalide ou n'existe plus."
              : err.message,
        );
      });
    return () => {
      active = false;
    };
  }, [token]);

  const onDownload = async (e: FormEvent) => {
    e.preventDefault();
    setDlError('');
    setDownloading(true);
    try {
      const blob = await api.downloadFile(token, password || undefined);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = info?.originalName || 'fichier';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      const status = (err as ApiError).status;
      setDlError(
        status === 401
          ? 'Mot de passe incorrect.'
          : status === 410
            ? 'Ce lien de téléchargement a expiré.'
            : (err as Error).message,
      );
    } finally {
      setDownloading(false);
    }
  };

  if (loadError) {
    return (
      <section className="card download-card" aria-labelledby="dl-title">
        <h1 id="dl-title">Téléchargement</h1>
        <Alert kind="error">{loadError}</Alert>
      </section>
    );
  }

  if (!info) {
    return (
      <section className="card download-card">
        <p role="status">Chargement des informations…</p>
      </section>
    );
  }

  return (
    <section className="card download-card" aria-labelledby="dl-title">
      <h1 id="dl-title">Télécharger un fichier</h1>
      <dl className="meta">
        <div>
          <dt>Nom</dt>
          <dd data-testid="file-name">{info.originalName}</dd>
        </div>
        <div>
          <dt>Type</dt>
          <dd>{info.mimeType}</dd>
        </div>
        <div>
          <dt>Taille</dt>
          <dd>{formatBytes(info.size)}</dd>
        </div>
        <div>
          <dt>Expire le</dt>
          <dd>{formatDate(info.expiresAt)}</dd>
        </div>
      </dl>

      {dlError && <Alert kind="error">{dlError}</Alert>}

      <form onSubmit={onDownload} noValidate>
        {info.hasPassword && (
          <div className="field">
            <label htmlFor="dl-password">Ce fichier est protégé — mot de passe</label>
            <input
              id="dl-password"
              type="password"
              autoComplete="off"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              data-testid="download-password"
            />
          </div>
        )}
        <button type="submit" className="btn btn-primary btn-block" disabled={downloading} data-testid="download-btn">
          {downloading ? 'Téléchargement…' : 'Télécharger le fichier'}
        </button>
      </form>
    </section>
  );
}
