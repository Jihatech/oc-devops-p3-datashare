import { useCallback, useEffect, useState } from 'react';
import * as api from '../api/client';
import type { FileView } from '../api/client';
import Alert from '../components/Alert';
import { formatBytes } from '../utils/format';

type Filter = 'all' | 'active' | 'expired';

function statusLabel(f: FileView): string {
  if (f.expired) return 'Expiré';
  const days = Math.ceil((new Date(f.expiresAt).getTime() - Date.now()) / (24 * 3600 * 1000));
  return days <= 1 ? 'Expire demain' : `Expire dans ${days} jours`;
}

export default function FilesPage() {
  const [files, setFiles] = useState<FileView[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setFiles(await api.listFiles(true));
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const copyLink = async (id: string, link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {
      window.prompt('Copiez le lien :', link);
    }
  };

  const onDelete = async (file: FileView) => {
    const ok = window.confirm(
      `Supprimer définitivement « ${file.originalName} » ? Cette action est irréversible.`,
    );
    if (!ok) return;
    try {
      await api.deleteFile(file.id);
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const displayed = files.filter((f) =>
    filter === 'all' ? true : filter === 'active' ? !f.expired : f.expired,
  );

  return (
    <section aria-labelledby="files-title">
      <h1 id="files-title">Mes fichiers</h1>
      <div className="tabs" role="tablist" aria-label="Filtrer les fichiers">
        {([
          ['all', 'Tous'],
          ['active', 'Actifs'],
          ['expired', 'Expiré'],
        ] as [Filter, string][]).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            className={`tab ${filter === key ? 'active' : ''}`}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <Alert kind="error">{error}</Alert>}

      {displayed.length === 0 ? (
        <p className="muted">Aucun fichier à afficher.</p>
      ) : (
        <div className="file-list">
          {displayed.map((f) => (
            <div className="file-row" data-testid="history-row" key={f.id}>
              <span className="file-icon" aria-hidden="true">📄</span>
              <div className="file-main">
                <div className="file-name">
                  {f.originalName}
                  {f.hasPassword && (
                    <span className="lock" title="Protégé par mot de passe">
                      {' '}🔒
                    </span>
                  )}
                </div>
                <div className={`file-sub ${f.expired ? 'expired' : ''}`}>
                  {statusLabel(f)} · {formatBytes(f.size)}
                </div>
              </div>
              <div className="file-actions">
                {f.expired ? (
                  <span className="expired-note">Ce fichier a expiré, il n'est plus stocké chez nous.</span>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-coral btn-sm"
                      onClick={() => copyLink(f.id, f.link)}
                    >
                      {copiedId === f.id ? 'Copié !' : 'Accéder au lien'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => onDelete(f)}
                      data-testid="delete-btn"
                    >
                      <span aria-hidden="true">🗑</span> Supprimer
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
