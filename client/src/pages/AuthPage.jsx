import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import './AuthPage.css';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === 'register';

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  function fillDemoCredentials(demoEmail) {
    setMode('login');
    setEmail(demoEmail);
    setPassword('password123');
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (isRegister) {
        await register({ name, email, password });
      } else {
        await login({ email, password });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="card auth-card">
        <header className="auth-header">
          <h1 className="brand-title">BGT</h1>
          <p className="muted-text">Blood Glucose Tracker</p>
        </header>

        <h2 className="auth-title">{isRegister ? 'Sign up' : 'Log in'}</h2>

        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack-form" noValidate>
          {isRegister && (
            <label className="field">
              <span>Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sanjay"
                autoComplete="name"
                required
              />
            </label>
          )}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
            />
          </label>

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : isRegister
                ? 'Create account'
                : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          <button
            type="button"
            className="btn-link"
            onClick={() => switchMode(isRegister ? 'login' : 'register')}
          >
            {isRegister ? 'Log in' : 'Sign up'}
          </button>
        </p>

        {!isRegister && (
          <div className="demo-box">
            <span className="muted-text">Demo accounts:</span>
            <div className="demo-actions">
              <button
                type="button"
                className="btn-link"
                onClick={() => fillDemoCredentials('demo@gmail.com')}
              >
                Patient
              </button>
              <button
                type="button"
                className="btn-link"
                onClick={() => fillDemoCredentials('drsrinivas@bgt.com')}
              >
                Doctor
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
