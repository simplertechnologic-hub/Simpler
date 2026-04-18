import React, { useState, useEffect, useRef } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Camera, Crown, Shield, User as UserIcon, Mail, Phone, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/services/api';

const roleConfig = {
  dono: { icon: Crown, label: 'Dono', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  gerente: { icon: Shield, label: 'Gerente', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  corretor: { icon: UserIcon, label: 'Corretor', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
};

const Perfil = ({ user, onLogout }) => {
  const [me, setMe] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileRef = useRef(null);

  const load = async () => {
    try {
      const r = await api.get('/users/me');
      setMe(r.data);
      setForm({ name: r.data.name || '', email: r.data.email || '', phone: r.data.phone || '' });
    } catch (e) { console.error(e); }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async () => {
    if (!form.name.trim() || !form.email.trim()) { toast.error('Nome e email obrigatórios'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { toast.error('E-mail inválido'); return; }
    setSaving(true);
    try {
      const r = await api.put('/users/me', form);
      setMe(r.data);
      // Update localStorage cached user so Header reflects changes
      try {
        const stored = JSON.parse(localStorage.getItem('hauscrm_user') || '{}');
        localStorage.setItem('hauscrm_user', JSON.stringify({ ...stored, ...r.data }));
      } catch (_) { /* ignore */ }
      toast.success('Perfil atualizado!');
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Erro');
    } finally { setSaving(false); }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('Imagem acima de 2MB'); return; }
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await api.post('/users/me/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMe(prev => ({ ...prev, avatar: r.data.avatar }));
      try {
        const stored = JSON.parse(localStorage.getItem('hauscrm_user') || '{}');
        localStorage.setItem('hauscrm_user', JSON.stringify({ ...stored, avatar: r.data.avatar }));
      } catch (_) { /* ignore */ }
      toast.success('Foto atualizada!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Erro ao enviar');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  if (!me) return <Layout user={user} onLogout={onLogout}><div className="p-8 text-center text-slate-500">Carregando...</div></Layout>;
  const rc = roleConfig[me.role] || roleConfig.corretor;
  const RoleIcon = rc.icon;

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in max-w-3xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="perfil-title">Meu Perfil</h1>
          <p className="text-sm text-slate-500 mt-0.5">Edite suas informações pessoais</p>
        </div>

        <Card className="border border-slate-200 shadow-sm mb-4">
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold text-slate-900">Foto & Identidade</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-5">
              <div className="relative">
                <Avatar className="w-20 h-20">
                  {me.avatar && <AvatarImage src={me.avatar} alt={me.name} />}
                  <AvatarFallback className="bg-blue-600 text-white text-2xl font-bold">{(me.name || '?').charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="absolute -bottom-1 -right-1 w-7 h-7 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-md transition-colors disabled:opacity-50"
                  data-testid="avatar-upload-btn"
                  aria-label="Alterar foto"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} data-testid="avatar-file-input" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-lg font-bold text-slate-900 truncate" data-testid="perfil-name">{me.name}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge className={`${rc.color} border text-[10px] px-2 py-0.5`}><RoleIcon className="w-3 h-3 mr-1" /> {rc.label}</Badge>
                  {me.empresa_id && <span className="text-xs text-slate-500 flex items-center gap-1"><Building2 className="w-3 h-3" /> Empresa</span>}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border border-slate-200 shadow-sm">
          <CardHeader className="pb-2"><CardTitle className="text-base font-semibold text-slate-900">Dados pessoais</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5"><UserIcon className="w-3.5 h-3.5" /> Nome</Label>
              <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} data-testid="input-name" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> E-mail</Label>
              <Input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} data-testid="input-email" />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Telefone</Label>
              <Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="+5511999999999" data-testid="input-phone" />
            </div>
            <Button disabled={saving} onClick={handleSave} className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="save-profile-btn">
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Perfil;
