import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { UserPlus, Crown, Users as UsersIcon, User, Check, X, Shield, MoreVertical, Pencil, Trash2, Key, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { usersAPI } from '@/services/api';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const roleConfig = {
  dono: { label: 'Dono', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: Crown },
  gerente: { label: 'Gerente', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: Shield },
  corretor: { label: 'Corretor', color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: User },
};

const statusConfig = {
  ativo: { label: 'Ativo', color: 'bg-emerald-100 text-emerald-700' },
  pendente: { label: 'Pendente', color: 'bg-amber-100 text-amber-700' },
  rejeitado: { label: 'Rejeitado', color: 'bg-red-100 text-red-700' },
};

const Equipe = ({ user, onLogout }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', phone: '', role: 'corretor', gerente_id: '' });
  const [gerentes, setGerentes] = useState([]);
  const [editOpen, setEditOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [pwdTarget, setPwdTarget] = useState(null);
  const [pwdNew, setPwdNew] = useState('');
  const [pwdShow, setPwdShow] = useState(false);
  const [pwdSaved, setPwdSaved] = useState(null);

  const isDono = user?.role === 'dono';
  const isGerente = user?.role === 'gerente';

  const openEdit = (u) => {
    setEditUser({ id: u.id, name: u.name || '', email: u.email || '', phone: u.phone || '', role: u.role, gerente_id: u.gerente_id || '' });
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editUser.name.trim() || !editUser.email.trim()) {
      toast.error('Nome e e-mail são obrigatórios');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editUser.email)) {
      toast.error('E-mail inválido');
      return;
    }
    try {
      const payload = { name: editUser.name, email: editUser.email, phone: editUser.phone };
      if (isDono && (editUser.role === 'gerente' || editUser.role === 'corretor')) {
        payload.role = editUser.role;
        if (editUser.role === 'corretor') {
          payload.gerente_id = editUser.gerente_id || null;
        }
      }
      await usersAPI.edit(editUser.id, payload);
      toast.success('Usuário atualizado!');
      setEditOpen(false);
      setEditUser(null);
      fetchUsers();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Erro ao atualizar');
    }
  };

  const handleResetPassword = async () => {
    if (!pwdTarget) return;
    if (pwdNew.length < 6) { toast.error('Senha deve ter no mínimo 6 caracteres'); return; }
    try {
      const r = await usersAPI.resetPassword(pwdTarget.id, pwdNew);
      setPwdSaved({ name: r.data.user_name, password: r.data.new_password });
      setPwdTarget(null);
      setPwdNew('');
      toast.success('Senha redefinida!');
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Erro ao redefinir');
    }
  };

  const openPwdDialog = (u) => {
    // Generate a random 8-char password as default suggestion
    const rand = Math.random().toString(36).slice(-8);
    setPwdNew(rand);
    setPwdShow(true);
    setPwdTarget(u);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const isSelfDelete = deleteTarget.id === user?.id;
    try {
      await usersAPI.delete(deleteTarget.id);
      toast.success(isSelfDelete ? 'Conta excluída. Você será desconectado.' : 'Usuário excluído');
      setDeleteTarget(null);
      if (isSelfDelete && onLogout) {
        setTimeout(() => onLogout(), 1200);
        return;
      }
      fetchUsers();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Erro ao excluir');
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await usersAPI.getAll();
      setUsers(res.data);
      setGerentes(res.data.filter(u => u.role === 'gerente' && u.status === 'ativo'));
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleCreate = async () => {
    if (!newUser.name || !newUser.email || !newUser.password) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    try {
      const token = localStorage.getItem('hauscrm_token');
      await axios.post(`${API}/users/create`, newUser, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Usuário criado com sucesso!');
      setNewUser({ name: '', email: '', password: '', phone: '', role: 'corretor', gerente_id: '' });
      fetchUsers();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Erro ao criar usuário');
    }
  };

  const handleApprove = async (userId) => {
    try {
      const token = localStorage.getItem('hauscrm_token');
      await axios.put(`${API}/users/${userId}/approve`, {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Usuário aprovado!');
      fetchUsers();
    } catch (e) { toast.error('Erro ao aprovar'); }
  };

  const handleReject = async (userId) => {
    try {
      const token = localStorage.getItem('hauscrm_token');
      await axios.put(`${API}/users/${userId}/reject`, {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Usuário rejeitado');
      fetchUsers();
    } catch (e) { toast.error('Erro ao rejeitar'); }
  };

  const pendingUsers = users.filter(u => u.status === 'pendente');
  const activeUsers = users.filter(u => u.status !== 'pendente');

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="equipe-title">
              {isDono ? 'Gestão de Equipe' : 'Minha Equipe'}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {isDono ? 'Gerencie todos os usuários da sua imobiliária' : 'Gerencie seus corretores'}
            </p>
          </div>

          <Dialog>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 gap-2 text-white" data-testid="add-user-btn">
                <UserPlus className="w-4 h-4" />
                {isDono ? 'Novo Gerente/Corretor' : 'Novo Corretor'}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Criar Novo Usuário</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Nome *</Label>
                    <Input value={newUser.name} onChange={e => setNewUser(p => ({ ...p, name: e.target.value }))} placeholder="Nome completo" />
                  </div>
                  <div className="space-y-2">
                    <Label>E-mail *</Label>
                    <Input type="email" value={newUser.email} onChange={e => setNewUser(p => ({ ...p, email: e.target.value }))} placeholder="email@exemplo.com" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Senha *</Label>
                    <Input type="password" value={newUser.password} onChange={e => setNewUser(p => ({ ...p, password: e.target.value }))} placeholder="Mín 6 caracteres" />
                  </div>
                  <div className="space-y-2">
                    <Label>WhatsApp</Label>
                    <Input value={newUser.phone} onChange={e => setNewUser(p => ({ ...p, phone: e.target.value }))} placeholder="+5511999999999" />
                  </div>
                </div>
                {isDono && (
                  <div className="space-y-2">
                    <Label>Função *</Label>
                    <select className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm" value={newUser.role} onChange={e => setNewUser(p => ({ ...p, role: e.target.value }))}>
                      <option value="gerente">Gerente</option>
                      <option value="corretor">Corretor</option>
                    </select>
                  </div>
                )}
                {(isDono && newUser.role === 'corretor') && (
                  <div className="space-y-2">
                    <Label>Gerente Responsável *</Label>
                    <select className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm" value={newUser.gerente_id} onChange={e => setNewUser(p => ({ ...p, gerente_id: e.target.value }))}>
                      <option value="">Selecione...</option>
                      {gerentes.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </select>
                  </div>
                )}
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={handleCreate}>Criar Usuário</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Pending Approvals */}
        {isDono && pendingUsers.length > 0 && (
          <Card className="border-amber-200 bg-amber-50/30 shadow-sm mb-6" data-testid="pending-approvals">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-amber-800">Aprovações Pendentes ({pendingUsers.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {pendingUsers.map(u => {
                  const rc = roleConfig[u.role] || roleConfig.corretor;
                  return (
                    <div key={u.id} className="flex items-center gap-4 p-3 bg-white rounded-xl border border-amber-200">
                      <Avatar className="w-10 h-10">
                        <AvatarFallback className="bg-amber-600 text-white text-xs font-semibold">{u.name?.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-900">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </div>
                      <Badge className={`${rc.color} border text-xs`}>{rc.label}</Badge>
                      <div className="flex gap-1">
                        <Button size="sm" onClick={() => handleApprove(u.id)} className="h-8 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white" data-testid={`approve-${u.id}`}>
                          <Check className="w-3.5 h-3.5" /> Aprovar
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleReject(u.id)} className="h-8 gap-1 text-red-600 hover:bg-red-50 border-red-200" data-testid={`reject-${u.id}`}>
                          <X className="w-3.5 h-3.5" /> Rejeitar
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Users Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
          {activeUsers.map(u => {
            const rc = roleConfig[u.role] || roleConfig.corretor;
            const sc = statusConfig[u.status] || statusConfig.ativo;
            const RoleIcon = rc.icon;
            // Permissions:
            // - Dono on his OWN card: edit + self-delete conta
            // - Dono on others (non-dono): edit + delete
            // - Gerente: only his own corretores
            const isSelf = u.id === user?.id;
            const canManage = isDono
              ? (isSelf || u.role !== 'dono')
              : (u.role === 'corretor' && u.gerente_id === user?.id);
            return (
              <Card key={u.id} className="border border-slate-200 shadow-sm relative group" data-testid={`user-card-${u.id}`}>
                {canManage && (
                  <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          className="w-7 h-7 flex items-center justify-center rounded-md bg-white/90 hover:bg-slate-100 border border-slate-200 text-slate-600"
                          aria-label="Ações"
                          data-testid={`user-actions-btn-${u.id}`}
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem onClick={() => openEdit(u)} data-testid={`edit-user-${u.id}`}>
                          <Pencil className="w-3.5 h-3.5 mr-2" /> Editar usuário
                        </DropdownMenuItem>
                        {isDono && u.role !== 'dono' && (
                          <DropdownMenuItem onClick={() => openPwdDialog(u)} data-testid={`reset-pwd-${u.id}`}>
                            <Key className="w-3.5 h-3.5 mr-2" /> Redefinir senha
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(u)}
                          className="text-red-600 focus:text-red-700 focus:bg-red-50"
                          data-testid={`delete-user-${u.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-2" /> Excluir usuário
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
                <CardContent className="p-5">
                  <div className="flex items-start gap-3 mb-4">
                    <Avatar className="w-12 h-12">
                      <AvatarFallback className="bg-blue-600 text-white font-semibold">{u.name?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{u.name}</p>
                      <p className="text-xs text-slate-500 truncate">{u.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mb-3">
                    <Badge className={`${rc.color} border text-[10px] px-2 py-0.5`}>
                      <RoleIcon className="w-3 h-3 mr-1" /> {rc.label}
                    </Badge>
                    <Badge className={`${sc.color} text-[10px] px-2 py-0.5`}>{sc.label}</Badge>
                  </div>
                  {u.phone && <p className="text-xs text-slate-500">{u.phone}</p>}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Edit User Dialog */}
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent data-testid="edit-user-dialog">
            <DialogHeader>
              <DialogTitle>Editar Usuário</DialogTitle>
            </DialogHeader>
            {editUser && (
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>Nome *</Label>
                  <Input
                    value={editUser.name}
                    onChange={e => setEditUser(p => ({ ...p, name: e.target.value }))}
                    data-testid="edit-user-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>E-mail *</Label>
                  <Input
                    type="email"
                    value={editUser.email}
                    onChange={e => setEditUser(p => ({ ...p, email: e.target.value }))}
                    data-testid="edit-user-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Telefone</Label>
                  <Input
                    value={editUser.phone}
                    onChange={e => setEditUser(p => ({ ...p, phone: e.target.value }))}
                    placeholder="+5511999999999"
                    data-testid="edit-user-phone"
                  />
                </div>
                {isDono && editUser.role !== 'dono' && (
                  <div className="space-y-2">
                    <Label>Função</Label>
                    <select
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                      value={editUser.role}
                      onChange={e => setEditUser(p => ({ ...p, role: e.target.value }))}
                      data-testid="edit-user-role"
                    >
                      <option value="gerente">Gerente</option>
                      <option value="corretor">Corretor</option>
                    </select>
                  </div>
                )}
                {isDono && editUser.role === 'corretor' && (
                  <div className="space-y-2">
                    <Label>Gerente responsável</Label>
                    <select
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                      value={editUser.gerente_id || ''}
                      onChange={e => setEditUser(p => ({ ...p, gerente_id: e.target.value }))}
                      data-testid="edit-user-gerente"
                    >
                      <option value="">Sem gerente</option>
                      {gerentes.map(g => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={handleSaveEdit}
                  data-testid="save-edit-user-btn"
                >
                  Salvar alterações
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
          <AlertDialogContent data-testid="delete-user-dialog">
            <AlertDialogHeader>
              <AlertDialogTitle>
                {deleteTarget?.id === user?.id ? 'Excluir minha conta?' : 'Excluir usuário?'}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {deleteTarget?.id === user?.id ? (
                  <>Esta ação é <strong>irreversível</strong>. Sua conta de <strong>Dono</strong> será removida e você será desconectado imediatamente.</>
                ) : (
                  <>Esta ação é <strong>irreversível</strong>. O usuário <strong>{deleteTarget?.name}</strong> será removido da sua imobiliária.</>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="cancel-delete-user">Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirmDelete}
                className="bg-red-600 hover:bg-red-700 text-white"
                data-testid="confirm-delete-user"
              >
                {deleteTarget?.id === user?.id ? 'Excluir minha conta' : 'Excluir'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Reset Password Dialog */}
        <Dialog open={!!pwdTarget} onOpenChange={(v) => !v && setPwdTarget(null)}>
          <DialogContent data-testid="reset-password-dialog">
            <DialogHeader>
              <DialogTitle>Redefinir senha — {pwdTarget?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                <strong>Importante:</strong> senhas são armazenadas com criptografia one-way (bcrypt), então não é possível "ver" a senha atual.
                Defina uma nova senha aqui — ela será exibida para você uma única vez ao salvar.
              </div>
              <div className="space-y-2">
                <Label>Nova senha (mín 6 caracteres)</Label>
                <div className="relative">
                  <Input
                    type={pwdShow ? 'text' : 'password'}
                    value={pwdNew}
                    onChange={e => setPwdNew(e.target.value)}
                    className="pr-10"
                    data-testid="new-password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setPwdShow(v => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                    aria-label={pwdShow ? 'Ocultar' : 'Mostrar'}
                    data-testid="toggle-password-visibility"
                  >
                    {pwdShow ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => { setPwdNew(Math.random().toString(36).slice(-8)); setPwdShow(true); }}
                  className="text-xs text-blue-600 hover:underline"
                  data-testid="generate-password-btn"
                >
                  Gerar senha aleatória
                </button>
              </div>
              <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={handleResetPassword} data-testid="confirm-reset-password">
                Salvar nova senha
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Saved Password Display */}
        <Dialog open={!!pwdSaved} onOpenChange={(v) => !v && setPwdSaved(null)}>
          <DialogContent data-testid="saved-password-dialog">
            <DialogHeader>
              <DialogTitle>Senha redefinida com sucesso</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <p className="text-sm text-slate-600">
                Nova senha de <strong>{pwdSaved?.name}</strong>:
              </p>
              <div className="p-4 bg-slate-900 text-white font-mono text-lg tracking-wider rounded-lg text-center select-all" data-testid="revealed-password">
                {pwdSaved?.password}
              </div>
              <p className="text-xs text-slate-500">
                ⚠️ Copie ou envie essa senha agora com segurança — ela não será exibida novamente.
              </p>
              <Button
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                onClick={() => { navigator.clipboard.writeText(pwdSaved?.password || ''); toast.success('Copiado!'); }}
                data-testid="copy-password-btn"
              >
                Copiar senha
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {users.length === 0 && !loading && (
          <div className="text-center py-16">
            <p className="text-slate-500">Nenhum membro na equipe ainda.</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Equipe;
