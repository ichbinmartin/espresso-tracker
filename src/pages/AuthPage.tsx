import { useState } from 'react';

interface Props {
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
}

type Mode = 'login' | 'register' | 'reset';

export default function AuthPage({ onSignIn, onSignUp, onResetPassword }: Props) {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await onSignIn(email, password);
      } else if (mode === 'register') {
        await onSignUp(email, password);
        setMessage('Registrierung erfolgreich! Bitte bestätige deine E-Mail.');
      } else {
        await onResetPassword(email);
        setMessage('Ein Reset-Link wurde an deine E-Mail gesendet.');
      }
    } catch (err: any) {
      setError(err.message || 'Ein Fehler ist aufgetreten.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-logo">☕</div>
        <h1>Espresso Tracker</h1>
        <p className="auth-subtitle">
          {mode === 'login' && 'Einloggen'}
          {mode === 'register' && 'Registrieren'}
          {mode === 'reset' && 'Passwort zurücksetzen'}
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-field">
            <label htmlFor="email">E-Mail</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="deine@email.de"
            />
          </div>

          {mode !== 'reset' && (
            <div className="form-field">
              <label htmlFor="password">Passwort</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="Mindestens 6 Zeichen"
              />
            </div>
          )}

          {error && <div className="form-error">{error}</div>}
          {message && <div className="form-success">{message}</div>}

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Laden...' : mode === 'login' ? 'Einloggen' : mode === 'register' ? 'Registrieren' : 'Link senden'}
          </button>
        </form>

        <div className="auth-links">
          {mode === 'login' && (
            <>
              <button className="link-btn" onClick={() => { setMode('register'); setError(''); setMessage(''); }}>
                Noch kein Konto? Registrieren
              </button>
              <button className="link-btn" onClick={() => { setMode('reset'); setError(''); setMessage(''); }}>
                Passwort vergessen?
              </button>
            </>
          )}
          {mode === 'register' && (
            <button className="link-btn" onClick={() => { setMode('login'); setError(''); setMessage(''); }}>
              Bereits ein Konto? Einloggen
            </button>
          )}
          {mode === 'reset' && (
            <button className="link-btn" onClick={() => { setMode('login'); setError(''); setMessage(''); }}>
              Zurück zum Login
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
