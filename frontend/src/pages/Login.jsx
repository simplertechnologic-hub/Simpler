import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { authAPI } from '@/services/api';

const Login = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await authAPI.login(email, password);
      const { access_token, user, empresa } = response.data;
      localStorage.setItem('hauscrm_token', access_token);
      if (user.status === 'pendente') {
        toast.warning('Seu cadastro está pendente de aprovação pelo Dono.');
      } else {
        toast.success(`Bem-vindo(a), ${user.name}!`);
      }
      onLogin({ ...user, empresa });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Credenciais inválidas');
    } finally {
      setLoading(false);
    }
  };

  const roleLabels = { dono: 'Dono', gerente: 'Gerente', corretor: 'Corretor' };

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
              <div className="flex items-center gap-2"><Badge className="bg-amber-100 text-amber-700 text-[9px] px-1.5">DONO</Badge> adm@gmail.com / adm1234</div>
              <div className="flex items-center gap-2"><Badge className="bg-blue-100 text-blue-700 text-[9px] px-1.5">GERENTE</Badge> gerente@gmail.com / gerente1234</div>
              <div className="flex items-center gap-2"><Badge className="bg-emerald-100 text-emerald-700 text-[9px] px-1.5">CORRETOR</Badge> corretor@gmail.com / corretor1234</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
