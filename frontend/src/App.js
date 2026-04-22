import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import '@/App.css';
import { Toaster } from '@/components/ui/sonner';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import Dashboard from '@/pages/Dashboard';
import Pipeline from '@/pages/Pipeline';
import Negocios from '@/pages/Negocios';
import NegocioDetalhe from '@/pages/NegocioDetalhe';
import Documentos from '@/pages/Documentos';
import Imoveis from '@/pages/Imoveis';
import Relatorios from '@/pages/Relatorios';
import Ranking from '@/pages/Ranking';
import Comissoes from '@/pages/Comissoes';
import CoachIA from '@/pages/CoachIA';
import Equipe from '@/pages/Equipe';
import Notificacoes from '@/pages/Notificacoes';
import Perfil from '@/pages/Perfil';
import Agenda from '@/pages/Agenda';
import ReminderWatcher from '@/components/ReminderWatcher';

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('hauscrm_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('hauscrm_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('hauscrm_user');
    localStorage.removeItem('hauscrm_token');
  };

  const ProtectedRoute = ({ children, roles = [] }) => {
    if (!user) return <Navigate to="/login" />;
    if (roles.length > 0 && !roles.includes(user.role)) return <Navigate to="/" />;
    return children;
  };

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={!user ? <Login onLogin={handleLogin} /> : <Navigate to="/" />} />
          <Route path="/register" element={!user ? <Register /> : <Navigate to="/" />} />
          <Route path="/" element={<ProtectedRoute><Dashboard user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/pipeline" element={<ProtectedRoute><Pipeline user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/agenda" element={<ProtectedRoute><Agenda user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/negocios" element={<ProtectedRoute><Negocios user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/negocios/:id" element={<ProtectedRoute><NegocioDetalhe user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/documentos" element={<ProtectedRoute><Documentos user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/imoveis" element={<ProtectedRoute><Imoveis user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/relatorios" element={<ProtectedRoute><Relatorios user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/ranking" element={<ProtectedRoute><Ranking user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/comissoes" element={<ProtectedRoute><Comissoes user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/coach" element={<ProtectedRoute><CoachIA user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/equipe" element={<ProtectedRoute roles={['dono', 'gerente']}><Equipe user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/notificacoes" element={<ProtectedRoute><Notificacoes user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/perfil" element={<ProtectedRoute><Perfil user={user} onLogout={handleLogout} /></ProtectedRoute>} />
          <Route path="/configuracoes" element={<ProtectedRoute><ConfiguracoesPlaceholder user={user} onLogout={handleLogout} /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
      {user && <ReminderWatcher />}
      <Toaster position="top-right" richColors />
    </div>
  );
}

// Placeholder pages for Notifications and Settings
const NotificacoesPlaceholder = ({ user, onLogout }) => {
  const Layout = require('@/components/Layout').default;
  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-6 lg:p-8 animate-fade-in">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">Notificações</h1>
        <p className="text-sm text-slate-500 mb-8">Sistema de notificações (WhatsApp, E-mail, Google Agenda)</p>
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center">
          <p className="text-slate-500">Notificações automáticas serão configuradas na próxima fase.</p>
          <p className="text-xs text-slate-400 mt-2">Integração com WhatsApp Business API, Google Calendar e E-mail</p>
        </div>
      </div>
    </Layout>
  );
};

const ConfiguracoesPlaceholder = ({ user, onLogout }) => {
  const Layout = require('@/components/Layout').default;
  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-6 lg:p-8 animate-fade-in">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">Configurações</h1>
        <p className="text-sm text-slate-500 mb-8">Gerencie as configurações do sistema</p>
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center">
          <p className="text-slate-500">Configurações avançadas serão implementadas na próxima fase.</p>
        </div>
      </div>
    </Layout>
  );
};

export default App;
