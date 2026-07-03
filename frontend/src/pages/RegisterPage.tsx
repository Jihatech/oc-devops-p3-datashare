import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import Alert from '../components/Alert';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (password !== confirm) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    setLoading(true);
    try {
      await register(email, password);
      navigate('/upload');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="panel card" aria-labelledby="register-title">
      <h1 id="register-title">Créer un compte</h1>
      {error && <Alert kind="error">{error}</Alert>}
      <form onSubmit={onSubmit} noValidate>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            placeholder="Saisissez votre email…"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            data-testid="email-input"
          />
        </div>
        <div className="field">
          <label htmlFor="password">Mot de passe</label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Saisissez votre mot de passe…"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            data-testid="password-input"
          />
        </div>
        <div className="field">
          <label htmlFor="confirm">Vérification du mot de passe</label>
          <input
            id="confirm"
            type="password"
            autoComplete="new-password"
            required
            placeholder="Saisissez-le à nouveau"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            data-testid="confirm-input"
          />
        </div>
        <p className="switch-link">
          <Link to="/login">J'ai déjà un compte</Link>
        </p>
        <button type="submit" className="btn btn-coral btn-block" disabled={loading} data-testid="submit">
          {loading ? 'Création…' : 'Créer mon compte'}
        </button>
      </form>
    </section>
  );
}
