import { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { request } from './api.js';
import { Board } from './Board.jsx';
import './style.css';

function SignIn({ note, onSignIn }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signIn(event) {
    event.preventDefault();
    const credentials = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      const { user } = await request('/auth/login', { method: 'POST', body: credentials });
      onSignIn(user);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="main" className="sign-in" tabIndex={-1}>
      <section className="panel sign-in-panel" aria-labelledby="sign-in-title">
        <h2 id="sign-in-title">Sign in</h2>
        <p className="muted">Use your mailroom or student account to access the parcel board.</p>
        {note && !error && <p role="status" className="message">{note}</p>}
        <form onSubmit={signIn} className="stack">
          <label htmlFor="username">Username</label>
          <input id="username" name="username" autoComplete="username" maxLength={40} required />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" name="password" autoComplete="current-password" required />
          {error && <p role="alert" className="message error">{error}</p>}
          <button className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </section>
    </main>
  );
}

function App() {
  const [user, setUser] = useState(undefined);
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    request('/auth/me', { signal: controller.signal }).then(({ user }) => setUser(user)).catch((failure) => {
      if (failure.status === 401) setUser(null);
      else if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [retry]);

  const onExpired = useCallback(() => {
    setError('');
    setNote('Your session ended. Sign in again to continue.');
    setUser(null);
  }, []);

  async function signOut() {
    setLeaving(true);
    setError('');
    try {
      await request('/auth/logout', { method: 'POST' });
      setNote('You signed out.');
      setUser(null);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setLeaving(false);
    }
  }

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="app-header">
        <div className="shell header-inner">
          <h1>Campus Parcel Pickup Board</h1>
          {user && <div className="account">
            <div><strong>{user.displayName}</strong><p>{user.role === 'staff' ? 'Staff account' : user.studentId}</p></div>
            <button className="sign-out" disabled={leaving} onClick={signOut}>{leaving ? 'Signing out…' : 'Sign out'}</button>
          </div>}
        </div>
      </header>
      {user === undefined && <main id="main" className="shell" tabIndex={-1}>
        {error ? <div className="message error" role="alert">
          <p>{error}</p>
          <button onClick={() => { setError(''); setRetry(retry + 1); }}>Try again</button>
        </div> : <p role="status">Checking your session…</p>}
      </main>}
      {user === null && <SignIn note={note} onSignIn={setUser} />}
      {user && <Board user={user} onExpired={onExpired} signOutError={error} />}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
