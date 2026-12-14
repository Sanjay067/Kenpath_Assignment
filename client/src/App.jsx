import { useState } from 'react';
import './App.css';
import { AuthProvider } from './context/AuthProvider';
import { useAuth } from './hooks/useAuth';
import AuthPage from './pages/AuthPage';
import DoctorPage from './pages/DoctorPage';
import ReadingsPage from './pages/ReadingsPage';
import ReportsPage from './pages/ReportsPage';

function AppContent() {
  const { user, loading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('readings');

  if (loading) {
    return (
      <main className="auth-layout">
        <p className="muted-text">Loading...</p>
      </main>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const isDoctor = user.role === 'doctor';

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="top-bar-left">
          <div>
            <h1 className="brand-title">BGT</h1>
            <p className="muted-text">
              {isDoctor ? 'Doctor Portal' : 'Blood Glucose Tracker'}
            </p>
          </div>

          {!isDoctor && (
            <nav className="top-nav" aria-label="Main navigation">
              <button
                type="button"
                className={`top-nav-link ${activeTab === 'readings' ? 'active' : ''}`}
                onClick={() => setActiveTab('readings')}
              >
                Readings
              </button>
              <button
                type="button"
                className={`top-nav-link ${activeTab === 'reports' ? 'active' : ''}`}
                onClick={() => setActiveTab('reports')}
              >
                Reports
              </button>
            </nav>
          )}
        </div>

        <div className="top-bar-user">
          <span>
            Signed in as <strong>{user.name}</strong>
          </span>
          <button type="button" className="btn-secondary" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      <main>
        {isDoctor ? (
          <DoctorPage />
        ) : activeTab === 'readings' ? (
          <ReadingsPage />
        ) : (
          <ReportsPage />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
