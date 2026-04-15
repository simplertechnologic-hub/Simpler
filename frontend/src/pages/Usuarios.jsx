import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { UserPlus, Mail, Phone, Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const MOCK_USERS = [
  {
    id: '1',
    name: 'João Silva',
    email: 'joao@hauscrm.com',
    phone: '+5511999999999',
    role: 'corretor',
    status: 'ativo',
    leadsCount: 47,
    avatar: 'https://images.unsplash.com/photo-1576558656222-ba66febe3dec?w=100&h=100&fit=crop'
  },
  {
    id: '2',
    name: 'Maria Santos',
    email: 'maria@hauscrm.com',
    phone: '+5511988888888',
    role: 'corretor',
    status: 'ativo',
    leadsCount: 42,
    avatar: 'https://images.unsplash.com/photo-1762522927402-f390672558d8?w=100&h=100&fit=crop'
  },
  {
    id: '3',
    name: 'Pedro Oliveira',
    email: 'pedro@hauscrm.com',
    phone: '+5511977777777',
    role: 'corretor',
    status: 'ativo',
    leadsCount: 38,
    avatar: 'https://images.unsplash.com/photo-1651684215020-f7a5b6610f23?w=100&h=100&fit=crop'
  },
  {
    id: '4',
    name: 'Ana Costa',
    email: 'ana@hauscrm.com',
    phone: '+5511966666666',
    role: 'corretor',
    status: 'inativo',
    leadsCount: 0,
    avatar: 'https://i.pravatar.cc/150?u=4'
  },
];

const Usuarios = ({ user, onLogout }) => {
  const [users, setUsers] = useState(MOCK_USERS);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'corretor'
  });

  const handleAddUser = () => {
    if (!newUser.name || !newUser.email) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }

    toast.success('Usuário adicionado com sucesso!');
    setNewUser({ name: '', email: '', phone: '', role: 'corretor' });
  };

  const handleDeleteUser = (userId) => {
    toast.success('Usuário removido');
  };

  const getRoleBadge = (role) => {
    return role === 'admin' 
      ? 'bg-purple-100 text-purple-700 border-purple-200'
      : 'bg-blue-100 text-blue-700 border-blue-200';
  };

  const getStatusBadge = (status) => {
    return status === 'ativo'
      ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
      : 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="flex h-screen bg-[#FAFAFA]">
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-2" style={{ fontFamily: 'Outfit' }} data-testid="usuarios-title">
                Gerenciar Usuários
              </h1>
              <p className="text-sm text-slate-600">Administre corretores e permissões</p>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button className="bg-emerald-600 hover:bg-emerald-700 gap-2" data-testid="add-user-button">
                  <UserPlus className="w-4 h-4" />
                  Novo Usuário
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Adicionar Novo Usuário</DialogTitle>
                  <DialogDescription>Cadastre um novo corretor na plataforma</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Nome Completo *</Label>
                    <Input
                      placeholder="Nome do corretor"
                      value={newUser.name}
                      onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                      className="border-slate-300"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>E-mail *</Label>
                    <Input
                      type="email"
                      placeholder="email@exemplo.com"
                      value={newUser.email}
                      onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                      className="border-slate-300"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Telefone WhatsApp</Label>
                    <Input
                      placeholder="+5511999999999"
                      value={newUser.phone}
                      onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                      className="border-slate-300"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Função</Label>
                    <select
                      className="w-full h-10 px-3 rounded-md border border-slate-300 bg-white text-sm"
                      value={newUser.role}
                      onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                    >
                      <option value="corretor">Corretor</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </div>
                  <Button className="w-full bg-emerald-600 hover:bg-emerald-700" onClick={handleAddUser}>
                    Cadastrar Usuário
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {users.map((userItem) => (
              <Card key={userItem.id} className="border-slate-200 hover:border-slate-300 transition-all duration-200" data-testid={`user-card-${userItem.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={userItem.avatar} />
                        <AvatarFallback className="bg-emerald-600 text-white">{userItem.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-lg text-slate-900">{userItem.name}</CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge className={`${getRoleBadge(userItem.role)} border text-xs`}>
                            {userItem.role === 'admin' ? 'Admin' : 'Corretor'}
                          </Badge>
                          <Badge className={`${getStatusBadge(userItem.status)} border text-xs`}>
                            {userItem.status === 'ativo' ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Mail className="w-4 h-4" strokeWidth={1.5} />
                      <span className="truncate">{userItem.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Phone className="w-4 h-4" strokeWidth={1.5} />
                      <span>{userItem.phone}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 mb-4">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Leads Ativos</p>
                    <p className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Outfit' }}>{userItem.leadsCount}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" className="flex-1 gap-2 hover:bg-blue-50 hover:text-blue-600 border-slate-200" data-testid={`edit-user-${userItem.id}`}>
                      <Edit className="w-4 h-4" />
                      Editar
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="flex-1 gap-2 hover:bg-red-50 hover:text-red-600 border-slate-200"
                      onClick={() => handleDeleteUser(userItem.id)}
                      data-testid={`delete-user-${userItem.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                      Remover
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Usuarios;
