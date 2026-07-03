import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';

const YEAR = new Date().getFullYear();

export default function Layout({ children }: { children: ReactNode }) {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (isAuthenticated) {
    return (
      <div className="shell">
        <a className="skip-link" href="#contenu">
          Aller au contenu
        </a>
        <aside className="sidebar">
          <div>
            <Link to="/" className="brand-side">
              DataShare
            </Link>
            <nav className="side-nav" aria-label="Navigation principale">
              <span className="side-link active" aria-current="page">
                Mes fichiers
              </span>
            </nav>
          </div>
          <p className="copyright">Copyright DataShare® {YEAR}</p>
        </aside>
        <div className="content">
          <div className="content-top">
            <a href="#ajouter" className="btn btn-dark">
              Ajouter des fichiers
            </a>
            <button type="button" className="btn btn-link-coral" onClick={handleLogout}>
              <span aria-hidden="true">⎋</span> Déconnexion
            </button>
          </div>
          <main id="contenu" className="content-main">
            {children}
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="gradient-page">
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <header className="top-header">
        <Link to="/" className="brand">
          DataShare
        </Link>
        {location.pathname !== '/login' && (
          <Link to="/login" className="btn btn-dark">
            Se connecter
          </Link>
        )}
      </header>
      <main id="contenu" className="gradient-main">
        {children}
      </main>
      <footer className="corner-copyright">Copyright DataShare® {YEAR}</footer>
    </div>
  );
}
