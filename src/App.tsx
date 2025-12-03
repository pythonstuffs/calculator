import React, { useState } from 'react';
import Calculator from './components/Calculator';
import SecretChat from './components/SecretChat';
import Login from './components/Login';
import AdminPanel from './components/AdminPanel';
import { useAutoLock } from './hooks/useAutoLock';
import { useStore } from './lib/store';

function App() {
  const [view, setView] = useState<'calculator' | 'chat' | 'admin'>('calculator');
  const { currentUser, activeContact, setActiveContact } = useStore();

  useAutoLock(() => {
    setView('calculator');
    setActiveContact(null);
  });

  const renderContent = () => {
    if (view === 'admin') {
        return <AdminPanel onBack={() => setView('calculator')} />;
    }

    if (view === 'calculator') {
        return <Calculator onUnlock={() => setView('chat')} onAdmin={() => setView('admin')} />;
    }

    // Chat Flow - Direct to chat if both user and partner are set
    if (currentUser && activeContact) {
        return <SecretChat onLock={() => { setView('calculator'); setActiveContact(null); }} />;
    }

    // If user is logged in but no partner, show login (shouldn't happen with new flow)
    if (!currentUser) {
        return <Login />;
    }

    // Fallback to chat (shouldn't reach here)
    return <SecretChat onLock={() => { setView('calculator'); setActiveContact(null); }} />;
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      {renderContent()}
    </div>
  );
}

export default App;
