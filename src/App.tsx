import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './hooks/useAuth';
import { useCoffees } from './hooks/useCoffees';
import { useShots } from './hooks/useShots';
import { syncPendingOperations, getPendingOperations } from './lib/offline';
import AuthPage from './pages/AuthPage';
import ShotList from './pages/ShotList';
import ShotDetail from './pages/ShotDetail';
import ShotWizard from './pages/ShotWizard';
import AnalysisPage from './pages/AnalysisPage';
import CoffeesPage from './pages/CoffeesPage';
import type { Shot } from './types';

type View = 'list' | 'detail' | 'wizard' | 'analysis' | 'coffees';
type Tab = 'shots' | 'analysis' | 'coffees';

function App() {
  const { user, loading: authLoading, signIn, signUp, signOut, resetPassword } = useAuth();
  const { coffees, fetchCoffees, addCoffee, updateCoffee, deleteCoffee } = useCoffees(user?.id);
  const { shots, loading: shotsLoading, fetchShots, addShot, updateShot, deleteShot } = useShots(user?.id);

  const [view, setView] = useState<View>('list');
  const [selectedShot, setSelectedShot] = useState<Shot | null>(null);
  const [editShot, setEditShot] = useState<Shot | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('shots');
  const [syncing, setSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  // Sync on reconnect
  const doSync = useCallback(async () => {
    setSyncing(true);
    await syncPendingOperations();
    const pending = await getPendingOperations();
    setPendingCount(pending.length);
    if (pending.length === 0) {
      await fetchShots();
      await fetchCoffees();
    }
    setSyncing(false);
  }, [fetchShots, fetchCoffees]);

  useEffect(() => {
    if (!user) return;
    doSync();
    window.addEventListener('online', doSync);
    return () => window.removeEventListener('online', doSync);
  }, [user, doSync]);

  // Check pending ops periodically
  useEffect(() => {
    const check = async () => {
      const pending = await getPendingOperations();
      setPendingCount(pending.length);
    };
    check();
    const interval = setInterval(check, 5000);
    return () => clearInterval(interval);
  }, []);

  if (authLoading) {
    return <div className="loading-screen"><div className="loading-spinner" /><p>Laden...</p></div>;
  }

  if (!user) {
    return (
      <AuthPage
        onSignIn={async (e, p) => { await signIn(e, p); }}
        onSignUp={async (e, p) => { await signUp(e, p); }}
        onResetPassword={async (e) => { await resetPassword(e); }}
      />
    );
  }

  const lastShot = shots.length > 0 ? shots[0] : null;

  const handleSelectShot = (shot: Shot) => {
    setSelectedShot(shot);
    setView('detail');
  };

  const handleNewShot = () => {
    setEditShot(null);
    setView('wizard');
  };

  const handleEditShot = (shot: Shot) => {
    setEditShot(shot);
    setView('wizard');
  };

  const handleSaveShot = async (form: any) => {
    if (editShot) {
      await updateShot(editShot.id, form);
      return editShot as Shot;
    }
    return await addShot(form);
  };

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    if (tab === 'shots') setView('list');
    else if (tab === 'analysis') setView('analysis');
    else if (tab === 'coffees') setView('coffees');
  };

  return (
    <div className="app">
      {/* Sync indicator */}
      {(syncing || pendingCount > 0) && (
        <div className="sync-bar">
          {syncing ? 'Synchronisiere...' : `${pendingCount} Änderung(en) warten auf Sync`}
        </div>
      )}

      {/* Offline indicator */}
      {!navigator.onLine && (
        <div className="offline-bar">Offline – Daten werden lokal gespeichert</div>
      )}

      {/* Main content */}
      <div className="app-content">
        {view === 'list' && (
          <ShotList
            shots={shots}
            coffees={coffees}
            loading={shotsLoading}
            onRefresh={async () => { await fetchShots(); await fetchCoffees(); }}
            onSelect={handleSelectShot}
            onNewShot={handleNewShot}
          />
        )}

        {view === 'detail' && selectedShot && (
          <ShotDetail
            shot={selectedShot}
            coffees={coffees}
            onBack={() => { setView('list'); setActiveTab('shots'); }}
            onEdit={handleEditShot}
            onDelete={async (id) => { await deleteShot(id); }}
          />
        )}

        {view === 'wizard' && (
          <ShotWizard
            coffees={coffees}
            onSave={handleSaveShot}
            onAddCoffee={addCoffee}
            onCancel={() => { setView('list'); setActiveTab('shots'); setEditShot(null); }}
            lastShot={lastShot}
            editShot={editShot}
          />
        )}

        {view === 'analysis' && (
          <AnalysisPage
            shots={shots}
            coffees={coffees}
            onNewShot={handleNewShot}
          />
        )}

        {view === 'coffees' && (
          <CoffeesPage
            coffees={coffees}
            onAdd={addCoffee}
            onUpdate={updateCoffee}
            onDelete={deleteCoffee}
          />
        )}
      </div>

      {/* Bottom nav – visible except in wizard */}
      {view !== 'wizard' && view !== 'detail' && (
        <nav className="bottom-nav">
          <button
            className={`nav-item ${activeTab === 'shots' ? 'active' : ''}`}
            onClick={() => handleTabChange('shots')}
          >
            <span className="nav-icon">☕</span>
            <span className="nav-label">Shots</span>
          </button>
          <button
            className={`nav-item ${activeTab === 'analysis' ? 'active' : ''}`}
            onClick={() => handleTabChange('analysis')}
          >
            <span className="nav-icon">📊</span>
            <span className="nav-label">Analyse</span>
          </button>
          <button
            className={`nav-item ${activeTab === 'coffees' ? 'active' : ''}`}
            onClick={() => handleTabChange('coffees')}
          >
            <span className="nav-icon">🫘</span>
            <span className="nav-label">Kaffees</span>
          </button>
          <button className="nav-item" onClick={signOut}>
            <span className="nav-icon">↪</span>
            <span className="nav-label">Logout</span>
          </button>
        </nav>
      )}
    </div>
  );
}

export default App;
