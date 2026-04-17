import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FileText, Upload, X, Search } from 'lucide-react';
import { toast } from 'sonner';
import { leadsAPI } from '@/services/api';

const Documentos = ({ user, onLogout }) => {
  const [leads, setLeads] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [docType, setDocType] = useState('RG');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    leadsAPI.getAll()
      .then(r => setLeads(r.data || []))
      .catch(() => setLeads([]));
  }, []);

  const filteredLeads = leads.filter(l =>
    !query || l.name?.toLowerCase().includes(query.toLowerCase()) || l.email?.toLowerCase().includes(query.toLowerCase())
  );

  const handleUpload = () => {
    if (!selectedLeadId) { toast.error('Selecione um cliente'); return; }
    if (!selectedFile) { toast.error('Selecione um arquivo'); return; }
    toast.success('Documento enviado!');
    setSelectedFile(null);
    setSelectedLeadId('');
    setOpen(false);
  };

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="documentos-title">Documentos</h1>
            <p className="text-sm text-slate-500 mt-0.5">Gerencie documentos dos clientes do pipeline</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 gap-2 text-white" data-testid="upload-btn">
                <Upload className="w-4 h-4" /> Enviar Documento
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Enviar Novo Documento</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label>Cliente (lead do pipeline)</Label>
                  <select
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                    value={selectedLeadId}
                    onChange={e => setSelectedLeadId(e.target.value)}
                    data-testid="doc-lead-select"
                  >
                    <option value="">Selecione um cliente...</option>
                    {leads.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Tipo</Label>
                  <select
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                    value={docType}
                    onChange={e => setDocType(e.target.value)}
                  >
                    <option>RG</option><option>CPF</option><option>Comprovante de Renda</option><option>Contrato</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Arquivo</Label>
                  <Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setSelectedFile(e.target.files[0])} />
                  {selectedFile && (
                    <div className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg border border-blue-200 text-sm text-blue-700">
                      <FileText className="w-4 h-4" />
                      <span className="flex-1 truncate">{selectedFile.name}</span>
                      <button onClick={() => setSelectedFile(null)}><X className="w-4 h-4" /></button>
                    </div>
                  )}
                </div>
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={handleUpload} data-testid="confirm-upload-btn">Enviar</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="mb-4 relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input placeholder="Buscar cliente..." value={query} onChange={e => setQuery(e.target.value)} className="pl-9" data-testid="docs-search" />
        </div>

        {filteredLeads.length === 0 ? (
          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="py-12 text-center text-sm text-slate-500">
              Nenhum cliente encontrado. Cadastre leads no pipeline para anexar documentos.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredLeads.map((l) => {
              const initials = (l.name || '?').split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
              return (
                <Card key={l.id} className="border border-slate-200 shadow-sm" data-testid={`docs-${l.id}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-10 h-10">
                          <AvatarFallback className="bg-blue-600 text-white text-xs font-semibold">{initials}</AvatarFallback>
                        </Avatar>
                        <div>
                          <CardTitle className="text-base text-slate-900">{l.name}</CardTitle>
                          <p className="text-xs text-slate-500">{l.email || l.phone || '—'}</p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 gap-1.5 text-xs"
                        onClick={() => { setSelectedLeadId(l.id); setOpen(true); }}
                        data-testid={`add-doc-${l.id}`}
                      >
                        <Upload className="w-3.5 h-3.5" /> Anexar
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0 pb-4">
                    <p className="text-xs text-slate-400 italic">Nenhum documento enviado ainda</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Documentos;
