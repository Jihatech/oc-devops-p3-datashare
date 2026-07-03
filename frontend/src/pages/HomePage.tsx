import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import * as api from '../api/client';
import type { FileView } from '../api/client';
import Alert from '../components/Alert';
import {
  formatBytes,
  hasForbiddenExtension,
  MAX_FILE_SIZE,
} from '../utils/format';

type Filter = 'all' | 'active' | 'expired';

function statusLabel(f: FileView): string {
  if (f.expired) return 'Expiré';
  const days = Math.ceil((new Date(f.expiresAt).getTime() - Date.now()) / (24 * 3600 * 1000));
  return days <= 1 ? 'Expire demain' : `Expire dans ${days} jours`;
}

export default function HomePage() {
  const [files, setFiles] = useState<FileView[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [listError, setListError] = useState('');

  const [expiryDays, setExpiryDays] = useState(7);
  const [password, setPassword] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [lastLink, setLastLink] = useState('');
  const [copiedId, setCopiedId] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadHistory = useCallback(async () => {
    setListError('');
    try {
      setFiles(await api.listFiles(true));
    } catch (err) {
      setListError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const onUpload = async (e: FormEvent) => {
    e.preventDefault();
    setUploadError('');
    setLastLink('');
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setUploadError('Veuillez sélectionner un fichier.');
      return;
    }
    if (hasForbiddenExtension(file.name)) {
      setUploadError("Ce type de fichier n'est pas autorisé (.exe .bat .cmd .msi .dll .sh .ps1).");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setUploadError('Fichier trop volumineux (maximum 1 Go).');
      return;
    }
    if (password && password.length < 6) {
      setUploadError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setUploading(true);
    try {
      const created = await api.uploadFile(file, expiryDays, password || undefined);
      setLastLink(created.link);
      setPassword('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadHistory();
    } catch (err) {
      setUploadError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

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
      await loadHistory();
    } catch (err) {
      setListError((err as Error).message);
    }
  };

  const displayed = files.filter((f) =>
    filter === 'all' ? true : filter === 'active' ? !f.expired : f.expired,
  );

  return (
    <>
      <section className="card" id="ajouter" aria-labelledby="upload-title" style={{ marginBottom: '1.5rem' }}>
        <h2 id="upload-title">Ajouter un fichier</h2>
        {uploadError && <Alert kind="error">{uploadError}</Alert>}
        {lastLink && (
          <Alert kind="success">
            <div>
              <p style={{ margin: '0 0 0.4rem' }}>Lien de téléchargement généré :</p>
              <div className="link-row">
                <code data-testid="generated-link">{lastLink}</code>
                <button
                  type="button"
                  className="btn btn-coral btn-sm"
                  onClick={() => copyLink('__new', lastLink)}
                  data-testid="copy-link"
                >
                  {copiedId === '__new' ? 'Copié !' : 'Copier'}
                </button>
              </div>
            </div>
          </Alert>
        )}
        <form onSubmit={onUpload} noValidate>
          <div className="field">
            <label htmlFor="file">Fichier</label>
            <input id="file" type="file" ref={fileInputRef} required data-testid="file-input" />
          </div>
          <div className="field">
            <label htmlFor="expiry">Expiration du lien</label>
            <select
              id="expiry"
              value={expiryDays}
              onChange={(e) => setExpiryDays(Number(e.target.value))}
              data-testid="expiry-select"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <option key={d} value={d}>
                  {d} jour{d > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="upload-password">Mot de passe (optionnel)</label>
            <input
              id="upload-password"
              type="password"
              autoComplete="new-password"
              minLength={6}
              placeholder="Au moins 6 caractères"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              data-testid="upload-password"
            />
          </div>
          <button type="submit" className="btn btn-coral" disabled={uploading} data-testid="upload-submit">
            <span aria-hidden="true">⬆</span> {uploading ? 'Envoi…' : 'Générer le lien'}
          </button>
        </form>
      </section>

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

        {listError && <Alert kind="error">{listError}</Alert>}

        {displayed.length === 0 ? (
          <p className="muted">Aucun fichier à afficher.</p>
        ) : (
          <div className="file-list">
            {displayed.map((f) => (
              <div className="file-row" data-testid="history-row" key={f.id}>
                <span className="file-icon" aria-hidden="true">
                  📄
                </span>
                <div className="file-main">
                  <div className="file-name">
                    {f.originalName}
                    {f.hasPassword && (
                      <span className="lock" title="Protégé par mot de passe">
                        {' '}
                        🔒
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
                        {copiedId === f.id ? 'Copié !' : 'Copier le lien'}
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
    </>
  );
}
