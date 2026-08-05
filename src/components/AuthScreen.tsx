import { useState } from 'react';
import { useAuth } from '../context/useAuth';

interface AuthScreenProps {
  onContinueAsGuest: () => void;
}

export function AuthScreen({ onContinueAsGuest }: AuthScreenProps) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!email.trim() || !password) return;
    if (password.length < 6) {
      setError('Şifre en az 6 karakter olmalı.');
      return;
    }

    setLoading(true);
    const result =
      mode === 'signin' ? await signIn(email.trim(), password) : await signUp(email.trim(), password);
    setLoading(false);

    if (result.error) {
      setError(translateAuthError(result.error));
      return;
    }

    if (mode === 'signup') {
      setInfo('Hesabın oluşturuldu! E-postana gelen onay bağlantısına tıkladıktan sonra giriş yapabilirsin.');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card glass-panel fade-in">
        <div className="auth-logo">
          <img
            src="./favicon.svg"
            alt="Fra-NOT Logo"
            style={{ width: '72px', height: '72px', objectFit: 'contain', marginBottom: '8px' }}
          />
          <h2>Fra-NOT</h2>
        </div>

        <p className="auth-desc">
          {mode === 'signin'
            ? 'Verilerinin tüm cihazlarında senkron olması için giriş yap.'
            : 'Hesap oluştur, notların ve görevlerin her cihazda seninle olsun.'}
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <input
            type="email"
            placeholder="E-posta adresin..."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
            required
          />
          <input
            type="password"
            placeholder="Şifren..."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />

          {error && <div className="auth-message auth-error">{error}</div>}
          {info && <div className="auth-message auth-info">{info}</div>}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Lütfen bekle...' : mode === 'signin' ? 'Giriş Yap' : 'Kayıt Ol'}
          </button>
        </form>

        <button
          type="button"
          className="auth-switch-btn"
          onClick={() => {
            setMode(mode === 'signin' ? 'signup' : 'signin');
            setError(null);
            setInfo(null);
          }}
        >
          {mode === 'signin' ? 'Hesabın yok mu? Kayıt ol' : 'Zaten hesabın var mı? Giriş yap'}
        </button>

        <div className="auth-divider">
          <span>veya</span>
        </div>

        <button type="button" className="auth-guest-btn" onClick={onContinueAsGuest}>
          Misafir olarak devam et (senkron olmaz)
        </button>
      </div>

      <style>{`
        .auth-container {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100vw;
          height: 100vh;
          background-color: var(--bg-app);
          color: var(--text-primary);
          padding: 16px;
        }
        .auth-card {
          width: 400px;
          max-width: 100%;
          padding: 36px 30px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          text-align: center;
          border-radius: 16px;
        }
        .auth-logo h2 {
          font-family: var(--font-display);
          font-size: 24px;
        }
        .auth-desc {
          color: var(--text-secondary);
          font-size: 14px;
          line-height: 1.5;
        }
        .auth-form {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-top: 4px;
        }
        .auth-form input {
          width: 100%;
          padding: 12px 14px;
          border-radius: 10px;
          border: 1px solid var(--border);
          background: var(--bg-card);
          color: var(--text-primary);
        }
        .auth-message {
          font-size: 13px;
          padding: 10px 12px;
          border-radius: 8px;
          text-align: left;
          line-height: 1.4;
        }
        .auth-error {
          background: var(--accent-red-bg);
          color: var(--accent-red);
        }
        .auth-info {
          background: var(--accent-green-bg);
          color: var(--accent-green);
        }
        .auth-switch-btn {
          background: none;
          border: none;
          color: var(--accent);
          font-size: 13px;
          cursor: pointer;
          padding: 4px;
        }
        .auth-switch-btn:hover {
          text-decoration: underline;
        }
        .auth-divider {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          color: var(--text-muted);
          font-size: 12px;
        }
        .auth-divider::before,
        .auth-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: var(--border);
        }
        .auth-guest-btn {
          width: 100%;
          padding: 10px 14px;
          border-radius: 10px;
          border: 1px solid var(--border);
          background: transparent;
          color: var(--text-secondary);
          font-size: 13px;
          cursor: pointer;
        }
        .auth-guest-btn:hover {
          background: var(--bg-card);
          color: var(--text-primary);
        }
      `}</style>
    </div>
  );
}

function translateAuthError(message: string): string {
  if (message.includes('Invalid login credentials')) return 'E-posta veya şifre hatalı.';
  if (message.includes('User already registered')) return 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.';
  if (message.includes('Password should be at least')) return 'Şifre en az 6 karakter olmalı.';
  if (message.includes('Unable to validate email address')) return 'Geçerli bir e-posta adresi gir.';
  return message;
}
