import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, ArrowLeft, Crown, Users, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ROLE_OPTIONS = [
  { value: 'dono', label: 'Dono (Administrador)', desc: 'Criar nova imobiliária', icon: Crown, color: 'border-amber-500 bg-amber-50' },
  { value: 'gerente', label: 'Gerente', desc: 'Entrar em imobiliária existente', icon: Users, color: 'border-blue-500 bg-blue-50' },
  { value: 'corretor', label: 'Corretor', desc: 'Entrar em imobiliária existente', icon: User, color: 'border-emerald-500 bg-emerald-50' },
];

const Register = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [cnpjChecked, setCnpjChecked] = useState(null);
  const [gerentes, setGerentes] = useState([]);
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    phone: '', role: '', cnpj: '', empresa_name: '', gerente_id: '',
  });

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const selectRole = (role) => {
    setFormData(prev => ({ ...prev, role }));
    setStep(2);
  };

  const checkCnpj = async () => {
    if (!formData.cnpj || formData.cnpj.length < 14) {
      toast.error('Informe um CNPJ válido');
      return;
    }
    try {
      const res = await axios.get(`${API}/empresas/check-cnpj?cnpj=${encodeURIComponent(formData.cnpj)}`);
      setCnpjChecked(res.data);
      if (res.data.exists) {
        setGerentes(res.data.gerentes || []);
        if (formData.role === 'dono') {
          toast.error('Este CNPJ já possui um administrador cadastrado.');
          return;
        }
        toast.success(`Imobiliária encontrada: ${res.data.empresa?.name}`);
      } else {
        if (formData.role !== 'dono') {
          toast.error('CNPJ não encontrado. Cadastre-se como Dono para criar uma nova imobiliária.');
          return;
        }
        toast.info('CNPJ disponível! Preencha os dados da imobiliária.');
      }
      setStep(3);
    } catch (e) {
      if (formData.role === 'dono') {
        setCnpjChecked({ exists: false });
        setStep(3);
      } else {
        toast.error('CNPJ não encontrado');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      toast.error('As senhas não coincidem');
      return;
    }
    if (formData.password.length < 6) {
      toast.error('Senha deve ter no mínimo 6 caracteres');
      return;
    }
    setLoading(true);
    try {
      let res;
      if (formData.role === 'dono') {
        res = await axios.post(`${API}/auth/register/dono`, {
          name: formData.name, email: formData.email, password: formData.password,
          phone: formData.phone, cnpj: formData.cnpj, empresa_name: formData.empresa_name,
        });
      } else {
        res = await axios.post(`${API}/auth/register/member`, {
          name: formData.name, email: formData.email, password: formData.password,
          phone: formData.phone, cnpj: formData.cnpj, role: formData.role,
          gerente_id: formData.gerente_id || null,
        });
      }
      const { access_token, user } = res.data;
      localStorage.setItem('hauscrm_token', access_token);
      localStorage.setItem('hauscrm_user', JSON.stringify(user));
      toast.success('Conta criada com sucesso!');
      window.location.href = '/';
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Erro ao cadastrar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
      <Card className="w-full max-w-2xl shadow-xl border-slate-200" data-testid="register-card">
        <CardHeader className="space-y-4 text-center">
          {step > 1 && (
            <button onClick={() => setStep(step - 1)} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-blue-600 self-start">
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
          )}
          <div className="flex items-center justify-center gap-2.5">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white text-sm font-bold">IM</div>
            <h1 className="text-2xl font-bold text-slate-900">ImobCRM</h1>
          </div>
          <CardTitle className="text-lg">
            {step === 1 && 'Escolha seu perfil'}
            {step === 2 && 'Informe o CNPJ'}
            {step === 3 && 'Complete seu cadastro'}
          </CardTitle>
          <CardDescription>
            {step === 1 && 'Como você deseja usar o sistema?'}
            {step === 2 && (formData.role === 'dono' ? 'CNPJ da nova imobiliária' : 'CNPJ da imobiliária que deseja entrar')}
            {step === 3 && 'Preencha seus dados pessoais'}
          </CardDescription>

          {/* Progress */}
          <div className="flex items-center gap-2 justify-center pt-2">
            {[1, 2, 3].map(s => (
              <div key={s} className={`h-1.5 rounded-full transition-all ${s <= step ? 'bg-blue-600 w-10' : 'bg-slate-200 w-6'}`} />
            ))}
          </div>
        </CardHeader>

        <CardContent>
          {/* Step 1: Role Selection */}
          {step === 1 && (
            <div className="space-y-3">
              {ROLE_OPTIONS.map(opt => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.value}
                    onClick={() => selectRole(opt.value)}
                    className={`w-full flex items-center gap-4 p-4 border-2 rounded-xl text-left transition-all hover:shadow-md ${opt.color} border-opacity-50 hover:border-opacity-100`}
                    data-testid={`role-${opt.value}`}
                  >
                    <div className="p-2.5 bg-white rounded-lg shadow-sm">
                      <Icon className="w-5 h-5 text-slate-700" strokeWidth={1.8} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{opt.label}</p>
                      <p className="text-xs text-slate-500">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
              <p className="text-center text-sm text-slate-500 pt-2">
                Já tem conta? <Link to="/login" className="text-blue-600 hover:text-blue-700 font-medium">Fazer login</Link>
              </p>
            </div>
          )}

          {/* Step 2: CNPJ */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>CNPJ da Imobiliária *</Label>
                <Input
                  name="cnpj" placeholder="12.345.678/0001-99" value={formData.cnpj}
                  onChange={handleChange} data-testid="cnpj-input"
                  className="border-slate-300 focus:border-blue-500"
                />
              </div>
              {formData.role === 'dono' && (
                <div className="space-y-2">
                  <Label>Nome da Imobiliária *</Label>
                  <Input
                    name="empresa_name" placeholder="Minha Imobiliária" value={formData.empresa_name}
                    onChange={handleChange} data-testid="empresa-name-input"
                    className="border-slate-300 focus:border-blue-500"
                  />
                </div>
              )}
              <Button onClick={checkCnpj} className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11" data-testid="check-cnpj-btn">
                {formData.role === 'dono' ? 'Verificar e Continuar' : 'Buscar Imobiliária'}
              </Button>
            </div>
          )}

          {/* Step 3: Personal Data */}
          {step === 3 && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {cnpjChecked?.exists && (
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 text-sm text-blue-800">
                  Imobiliária: <strong>{cnpjChecked.empresa?.name}</strong>
                  {formData.role !== 'dono' && <span className="text-xs block mt-0.5">Seu cadastro ficará pendente até aprovação do Dono.</span>}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nome Completo *</Label>
                  <Input name="name" placeholder="Seu nome" value={formData.name} onChange={handleChange} required data-testid="name-input" className="border-slate-300" />
                </div>
                <div className="space-y-2">
                  <Label>E-mail *</Label>
                  <Input name="email" type="email" placeholder="email@exemplo.com" value={formData.email} onChange={handleChange} required data-testid="email-input" className="border-slate-300" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Senha *</Label>
                  <Input name="password" type="password" placeholder="Mín. 6 caracteres" value={formData.password} onChange={handleChange} required data-testid="password-input" className="border-slate-300" />
                </div>
                <div className="space-y-2">
                  <Label>Confirmar Senha *</Label>
                  <Input name="confirmPassword" type="password" placeholder="Repita a senha" value={formData.confirmPassword} onChange={handleChange} required data-testid="confirm-password-input" className="border-slate-300" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>WhatsApp *</Label>
                <Input name="phone" type="tel" placeholder="+5511999999999" value={formData.phone} onChange={handleChange} required data-testid="phone-input" className="border-slate-300" />
              </div>

              {formData.role === 'corretor' && gerentes.length > 0 && (
                <div className="space-y-2">
                  <Label>Selecionar Gerente</Label>
                  <select name="gerente_id" value={formData.gerente_id} onChange={handleChange} className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm" data-testid="gerente-select">
                    <option value="">Atribuir automaticamente</option>
                    {gerentes.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </div>
              )}

              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11" disabled={loading} data-testid="register-button">
                {loading ? 'Criando conta...' : 'Criar Conta'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Register;
