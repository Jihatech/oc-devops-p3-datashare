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

  // Le tableau de bord "Mes fichiers" utilise la sidebar ; tout le reste le dégradé + header.
  const isDashboard = isAuthenticated && location.pathname === '/files';

  if (isDashboard) {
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
              <Link to="/files" className="side-link active" aria-current="page">
                Mes fichiers
              </Link>
            </nav>
          </div>
          <p className="copyright">Copyright DataShare® {YEAR}</p>
        </aside>
        <div className="content">
          <div className="content-top">
            <Link to="/upload" className="btn btn-dark">
              Ajouter des fichiers
            </Link>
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
        {location.pathname !== '/login' &&
          (isAuthenticated ? (
            <Link to="/files" className="btn btn-dark">
              Mon espace
            </Link>
          ) : (
            <Link to="/login" className="btn btn-dark">
              Se connecter
            </Link>
          ))}
      </header>
      <main id="contenu" className="gradient-main">
        {children}
      </main>
      <footer className="corner-copyright">Copyright DataShare® {YEAR}</footer>
    </div>
  );
}
