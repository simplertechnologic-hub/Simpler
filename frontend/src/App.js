import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import '@/App.css';
import { Toaster } from '@/components/ui/sonner';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Clientes from '@/pages/Clientes';
import Processos from '@/pages/Processos';
import Documentos from '@/pages/Documentos';
import Imoveis from '@/pages/Imoveis';
import MeuRelatorio from '@/pages/MeuRelatorio';
import RelatorioGeral from '@/pages/RelatorioGeral';
import Usuarios from '@/pages/Usuarios';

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
  };

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={!user ? <Login onLogin={handleLogin} /> : <Navigate to="/" />} />
          <Route path="/" element={user ? <Dashboard user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} />
          <Route path="/clientes" element={user ? <Clientes user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} />
          <Route path="/processos" element={user ? <Processos user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} />
          <Route path="/documentos" element={user ? <Documentos user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} />
          <Route path="/imoveis" element={user ? <Imoveis user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} />
          <Route path="/meu-relatorio" element={user ? <MeuRelatorio user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} />
          <Route path="/relatorio-geral" element={user && user.role === 'admin' ? <RelatorioGeral user={user} onLogout={handleLogout} /> : <Navigate to="/" />} />
          <Route path="/usuarios" element={user && user.role === 'admin' ? <Usuarios user={user} onLogout={handleLogout} /> : <Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;