import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

const MOCK_USERS = [
  { id: '1', email: 'adm@gmail.com', password: 'adm1234', name: 'Administrador', role: 'admin' },
  { id: '2', email: 'corretor@gmail.com', password: 'corretor1234', name: 'Ana Rodrigues', role: 'corretor', phone: '+5511999999999' },
];

const Login = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);

    setTimeout(() => {
      const user = MOCK_USERS.find(u => u.email === email && u.password === password);
      if (user) {
        toast.success(`Bem-vindo(a), ${user.name}!`);
        onLogin(user);
      } else {
        toast.error('E-mail ou senha incorretos');
      }
      setLoading(false);
    }, 600);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
      <Card className="w-full max-w-md shadow-xl border-slate-200" data-testid="login-card">
        <CardHeader className="space-y-4 text-center">
          <div className="flex items-center justify-center gap-2.5">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white text-sm font-bold">IM</div>
            <h1 className="text-2xl font-bold text-slate-900">ImobCRM</h1>
          </div>
          <CardTitle className="text-lg">Acesse sua conta</CardTitle>
          <CardDescription>Sistema de gestão imobiliária</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required data-testid="email-input" className="border-slate-300 focus:border-blue-500 focus:ring-blue-500/20" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input id="password" type="password" placeholder="Digite sua senha" value={password} onChange={(e) => setPassword(e.target.value)} required data-testid="password-input" className="border-slate-300 focus:border-blue-500 focus:ring-blue-500/20" />
            </div>
            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11" disabled={loading} data-testid="login-button">
              {loading ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-slate-600">
            Não tem conta?{' '}
            <Link to="/register" className="text-blue-600 hover:text-blue-700 font-medium">Criar conta</Link>
          </p>

          <div className="mt-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">Contas de Teste</p>
            <div className="space-y-1.5 text-xs text-slate-600">
              <div><strong>ADM:</strong> adm@gmail.com / adm1234</div>
              <div><strong>Corretor:</strong> corretor@gmail.com / corretor1234</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
