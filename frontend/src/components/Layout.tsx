import { Link, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';

export default function Layout({ children }: { children: ReactNode }) {
  const { isAuthenticated, email, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <header className="app-header">
        <Link to="/" className="brand" aria-label="DataShare, accueil">
          <span aria-hidden="true">🔒</span> DataShare
        </Link>
        <nav aria-label="Navigation principale">
          {isAuthenticated ? (
            <div className="nav-right">
              <span className="user-email">{email}</span>
              <button type="button" className="btn btn-ghost" onClick={handleLogout}>
                Se déconnecter
              </button>
            </div>
          ) : (
            <div className="nav-right">
              <Link className="btn btn-ghost" to="/login">
                Connexion
              </Link>
              <Link className="btn btn-primary" to="/register">
                Créer un compte
              </Link>
            </div>
          )}
        </nav>
      </header>
      <main id="contenu" className="app-main">
        {children}
      </main>
      <footer className="app-footer">
        <p>DataShare — transfert sécurisé de fichiers · Projet 3 OpenClassrooms</p>
      </footer>
    </div>
  );
}
