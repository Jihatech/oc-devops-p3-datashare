import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import * as api from '../api/client';
import type { FileView } from '../api/client';
import Alert from '../components/Alert';
import {
  formatBytes,
  formatDate,
  hasForbiddenExtension,
  MAX_FILE_SIZE,
} from '../utils/format';

export default function HomePage() {
  const [files, setFiles] = useState<FileView[]>([]);
  const [includeExpired, setIncludeExpired] = useState(false);
  const [listError, setListError] = useState('');

  const [expiryDays, setExpiryDays] = useState(7);
  const [password, setPassword] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [lastLink, setLastLink] = useState('');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadHistory = useCallback(async () => {
    setListError('');
    try {
      setFiles(await api.listFiles(includeExpired));
    } catch (err) {
      setListError((err as Error).message);
    }
  }, [includeExpired]);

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

  const copyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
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

  return (
    <div className="dashboard">
      <section className="card" aria-labelledby="upload-title">
        <h1 id="upload-title">Envoyer un fichier</h1>
        {uploadError && <Alert kind="error">{uploadError}</Alert>}
        {lastLink && (
          <Alert kind="success">
            <p>Lien de téléchargement généré :</p>
            <div className="link-row">
              <code data-testid="generated-link">{lastLink}</code>
              <button type="button" className="btn btn-secondary" onClick={() => copyLink(lastLink)} data-testid="copy-link">
                {copied ? 'Copié !' : 'Copier'}
              </button>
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
          <button type="submit" className="btn btn-primary" disabled={uploading} data-testid="upload-submit">
            {uploading ? 'Envoi…' : 'Générer le lien'}
          </button>
        </form>
      </section>

      <section className="card" aria-labelledby="history-title">
        <div className="history-head">
          <h2 id="history-title">Mes fichiers</h2>
          <label className="toggle">
            <input
              type="checkbox"
              checked={includeExpired}
              onChange={(e) => setIncludeExpired(e.target.checked)}
              data-testid="include-expired"
            />
            Afficher les liens expirés
          </label>
        </div>
        {listError && <Alert kind="error">{listError}</Alert>}
        {files.length === 0 ? (
          <p className="muted">Aucun fichier pour le moment.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Nom</th>
                  <th scope="col">Taille</th>
                  <th scope="col">Envoyé le</th>
                  <th scope="col">Expire le</th>
                  <th scope="col">État</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {files.map((f) => (
                  <tr key={f.id} data-testid="history-row">
                    <td>
                      {f.originalName}
                      {f.hasPassword && (
                        <span className="badge" title="Protégé par mot de passe">
                          🔑
                        </span>
                      )}
                    </td>
                    <td>{formatBytes(f.size)}</td>
                    <td>{formatDate(f.createdAt)}</td>
                    <td>{formatDate(f.expiresAt)}</td>
                    <td>
                      <span className={`state ${f.expired ? 'state-expired' : 'state-valid'}`}>
                        {f.expired ? 'Expiré' : 'Valide'}
                      </span>
                    </td>
                    <td className="actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => copyLink(f.link)}
                        disabled={f.expired}
                      >
                        Copier le lien
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onDelete(f)}
                        data-testid="delete-btn"
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
