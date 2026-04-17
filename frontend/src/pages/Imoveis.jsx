import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, MapPin, Bed, Maximize, Trash2 } from 'lucide-react';
import { imoveisAPI } from '@/services/api';
import { formatBRL } from '@/lib/format';
import { toast } from 'sonner';

const Imoveis = ({ user, onLogout }) => {
  const [imoveis, setImoveis] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', address: '', city: '', price: '', property_type: 'Apartamento', bedrooms: '', area: '', description: '' });

  const fetchImoveis = async () => {
    try { const r = await imoveisAPI.getAll(); setImoveis(r.data); } catch (e) { console.error(e); }
  };
  useEffect(() => { fetchImoveis(); }, []);

  const handleCreate = async () => {
    if (!form.name || !form.address || !form.price) { toast.error('Preencha nome, endereço e valor'); return; }
    try {
      await imoveisAPI.create({ ...form, price: parseFloat(form.price), bedrooms: parseInt(form.bedrooms) || 0 });
      toast.success('Imóvel cadastrado!');
      setForm({ name: '', address: '', city: '', price: '', property_type: 'Apartamento', bedrooms: '', area: '', description: '' });
      setOpen(false);
      fetchImoveis();
    } catch (e) { toast.error('Erro ao cadastrar'); }
  };

  const handleDelete = async (id) => {
    try { await imoveisAPI.delete(id); toast.success('Imóvel removido'); fetchImoveis(); } catch (e) { toast.error('Erro'); }
  };

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="imoveis-title">Imóveis</h1>
            <p className="text-sm text-slate-500 mt-0.5">Cadastre e gerencie os imóveis da imobiliária</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 gap-2 text-white" data-testid="add-imovel-btn"><Plus className="w-4 h-4" /> Novo Imóvel</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Cadastrar Novo Imóvel</DialogTitle></DialogHeader>
              <div className="space-y-3 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label>Nome *</Label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Nome do imóvel" data-testid="imovel-name" /></div>
                  <div className="space-y-1"><Label>Tipo</Label>
                    <select className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm" value={form.property_type} onChange={e => setForm(p => ({ ...p, property_type: e.target.value }))}>
                      <option>Apartamento</option><option>Casa</option><option>Cobertura</option><option>Terreno</option><option>Sala Comercial</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1"><Label>Endereço *</Label><Input value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} placeholder="Rua, número, bairro" data-testid="imovel-address" /></div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1"><Label>Cidade</Label><Input value={form.city} onChange={e => setForm(p => ({ ...p, city: e.target.value }))} placeholder="São Paulo" /></div>
                  <div className="space-y-1"><Label>Valor (R$) *</Label><Input type="number" value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value }))} placeholder="650000" data-testid="imovel-price" /></div>
                  <div className="space-y-1"><Label>Quartos</Label><Input type="number" value={form.bedrooms} onChange={e => setForm(p => ({ ...p, bedrooms: e.target.value }))} placeholder="3" /></div>
                </div>
                <div className="space-y-1"><Label>Metragem</Label><Input value={form.area} onChange={e => setForm(p => ({ ...p, area: e.target.value }))} placeholder="85m²" /></div>
                <div className="space-y-1"><Label>Descrição</Label><Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Descrição do imóvel..." rows={2} /></div>
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={handleCreate} data-testid="save-imovel-btn">Cadastrar Imóvel</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {imoveis.length === 0 ? (
          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="p-12 text-center">
              <div className="p-4 bg-slate-100 rounded-2xl w-fit mx-auto mb-3"><MapPin className="w-8 h-8 text-slate-400" /></div>
              <p className="text-sm font-medium text-slate-600">Nenhum imóvel cadastrado</p>
              <p className="text-xs text-slate-400 mt-1">Clique em "+ Novo Imóvel" para começar</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
            {imoveis.map(im => (
              <Card key={im.id} className="border border-slate-200 shadow-sm hover:shadow-md transition-all" data-testid={`imovel-${im.id}`}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{im.name}</h3>
                      <div className="flex items-center gap-1 text-slate-500 mt-0.5"><MapPin className="w-3.5 h-3.5" /><span className="text-xs">{im.address}{im.city ? `, ${im.city}` : ''}</span></div>
                    </div>
                    <Badge className="bg-blue-100 text-blue-700 text-[10px]">{im.property_type}</Badge>
                  </div>
                  <div className="flex items-center gap-3 my-3 py-2 border-y border-slate-100">
                    {im.bedrooms > 0 && <div className="flex items-center gap-1"><Bed className="w-3.5 h-3.5 text-slate-400" /><span className="text-xs text-slate-600">{im.bedrooms}</span></div>}
                    {im.area && <div className="flex items-center gap-1"><Maximize className="w-3.5 h-3.5 text-slate-400" /><span className="text-xs text-slate-600">{im.area}</span></div>}
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-lg font-bold text-blue-600">{formatBRL(Number(im.price))}</p>
                    <Button size="sm" variant="ghost" className="h-8 text-red-500 hover:bg-red-50" onClick={() => handleDelete(im.id)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                  {im.description && <p className="text-xs text-slate-500 mt-2 line-clamp-2">{im.description}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Imoveis;
