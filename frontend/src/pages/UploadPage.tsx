import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import * as api from '../api/client';
import type { FileView } from '../api/client';
import Alert from '../components/Alert';
import {
  formatBytes,
  hasForbiddenExtension,
  MAX_FILE_SIZE,
} from '../utils/format';

const EXPIRY_LABELS: Record<number, string> = {
  1: 'Une journée',
  2: '2 jours',
  3: '3 jours',
  4: '4 jours',
  5: '5 jours',
  6: '6 jours',
  7: '7 jours',
};

function keptFor(days: number): string {
  if (days >= 7) return 'pendant une semaine';
  if (days <= 1) return 'pendant une journée';
  return `pendant ${days} jours`;
}

export default function UploadPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<File | null>(null);
  const [expiryDays, setExpiryDays] = useState(7);
  const [password, setPassword] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<FileView | null>(null);
  const [copied, setCopied] = useState(false);

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSelected(e.target.files?.[0] ?? null);
    setError('');
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selected) {
      setError('Veuillez sélectionner un fichier.');
      return;
    }
    if (hasForbiddenExtension(selected.name)) {
      setError("Ce type de fichier n'est pas autorisé (.exe .bat .cmd .msi .dll .sh .ps1).");
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setError('Fichier trop volumineux (maximum 1 Go).');
      return;
    }
    if (password && password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setUploading(true);
    try {
      setResult(await api.uploadFile(selected, expiryDays, password || undefined));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const copyLink = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copiez le lien :', result.link);
    }
  };

  // --- État de succès ---
  if (result) {
    return (
      <section className="panel card" aria-labelledby="up-title">
        <h1 id="up-title">Ajouter un fichier</h1>
        <div className="dl-file">
          <span className="file-icon" aria-hidden="true">📄</span>
          <div>
            <div className="file-name">{result.originalName}</div>
            <div className="dl-size">{formatBytes(result.size)}</div>
          </div>
        </div>
        <p role="status">
          Félicitations, ton fichier sera conservé chez nous {keptFor(expiryDays)} !
        </p>
        <div className="link-box">
          <a href={result.link} data-testid="generated-link">{result.link}</a>
        </div>
        <button type="button" className="btn btn-coral btn-block" onClick={copyLink} data-testid="copy-link">
          <span aria-hidden="true">⧉</span> {copied ? 'Copié !' : 'Copier le lien'}
        </button>
      </section>
    );
  }

  // --- Formulaire ---
  return (
    <section className="panel card" aria-labelledby="up-title">
      <h1 id="up-title">Ajouter un fichier</h1>
      {error && <Alert kind="error">{error}</Alert>}
      <form onSubmit={onSubmit} noValidate>
        <input
          ref={fileRef}
          id="file"
          type="file"
          onChange={onFileChange}
          className="visually-hidden-file"
          data-testid="file-input"
        />
        {selected ? (
          <div className="file-picked">
            <span className="file-icon" aria-hidden="true">📄</span>
            <div className="file-main">
              <div className="file-name">{selected.name}</div>
              <div className="dl-size">{formatBytes(selected.size)}</div>
            </div>
            <button type="button" className="btn btn-coral btn-sm" onClick={() => fileRef.current?.click()}>
              Changer
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="dropzone"
            onClick={() => fileRef.current?.click()}
          >
            <span aria-hidden="true">⬆</span>
            <span>Choisir un fichier</span>
            <small>Taille maximale : 1 Go</small>
          </button>
        )}

        <div className="field">
          <label htmlFor="upload-password">Mot de passe</label>
          <input
            id="upload-password"
            type="password"
            autoComplete="new-password"
            minLength={6}
            placeholder="Optionnel"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            data-testid="upload-password"
          />
        </div>
        <div className="field">
          <label htmlFor="expiry">Expiration</label>
          <select
            id="expiry"
            value={expiryDays}
            onChange={(e) => setExpiryDays(Number(e.target.value))}
            data-testid="expiry-select"
          >
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <option key={d} value={d}>
                {EXPIRY_LABELS[d]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-coral btn-block" disabled={uploading} data-testid="upload-submit">
          <span aria-hidden="true">⬆</span> {uploading ? 'Téléversement…' : 'Téléverser'}
        </button>
      </form>
    </section>
  );
}
