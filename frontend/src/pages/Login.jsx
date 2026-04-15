import React, { useState } from 'react';
import { Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

const MOCK_USERS = [
  { id: '1', email: 'admin@hauscrm.com', password: 'admin123', name: 'Administrador', role: 'admin' },
  { id: '2', email: 'corretor@hauscrm.com', password: 'corretor123', name: 'João Silva', role: 'corretor', phone: '+5511999999999' }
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
    }, 800);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-blue-50 p-4">
      <Card className="w-full max-w-md shadow-xl border-slate-200" data-testid="login-card">
        <CardHeader className="space-y-4">
          <div className="flex items-center justify-center gap-3">
            <div className="p-3 bg-emerald-600 rounded-lg">
              <Building2 className="w-8 h-8 text-white" strokeWidth={1.5} />
            </div>
            <h1 className="text-3xl font-bold text-slate-900" style={{ fontFamily: 'Outfit' }}>Haus CRM</h1>
          </div>
          <CardTitle className="text-xl text-center">Acesse sua conta</CardTitle>
          <CardDescription className="text-center">
            Sistema de gestão imobiliária
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="email-input"
                className="border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="password-input"
                className="border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20"
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-11 transition-all duration-200"
              disabled={loading}
              data-testid="login-button"
            >
              {loading ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
          <div className="mt-6 p-4 bg-slate-50 rounded-md border border-slate-200">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-2">Contas de Teste:</p>
            <div className="space-y-2 text-xs text-slate-600">
              <div>
                <strong>Admin:</strong> admin@hauscrm.com / admin123
              </div>
              <div>
                <strong>Corretor:</strong> corretor@hauscrm.com / corretor123
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;