import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const onUpload = () => navigate(isAuthenticated ? '/upload' : '/login');

  return (
    <div className="hero">
      <p>Tu veux partager un fichier ?</p>
      <button
        type="button"
        className="hero-upload"
        onClick={onUpload}
        aria-label="Partager un fichier"
        data-testid="hero-upload"
      >
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 15V4m0 0 4 4m-4-4-4 4M6 17a4 4 0 0 1-.5-7.97A6 6 0 0 1 17.7 8.4 3.5 3.5 0 0 1 18 15"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
