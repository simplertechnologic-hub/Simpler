import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FileText, Upload, X, Search, Download, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { leadsAPI, documentsAPI } from '@/services/api';

const docTypeColors = {
  'RG': 'bg-blue-100 text-blue-700', 'CPF': 'bg-purple-100 text-purple-700',
  'Comprovante de Renda': 'bg-emerald-100 text-emerald-700', 'Contrato': 'bg-amber-100 text-amber-700',
  'Outro': 'bg-slate-100 text-slate-600',
};

const fmtSize = (b) => {
  if (!b) return '0 B';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
};

const Documentos = ({ user, onLogout }) => {
  const [leads, setLeads] = useState([]);
  const [docs, setDocs] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [docType, setDocType] = useState('RG');
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [expanded, setExpanded] = useState({});
  const toggle = (id) => setExpanded(p => ({ ...p, [id]: !p[id] }));

  const loadAll = async () => {
    try {
      const [lr, dr] = await Promise.all([leadsAPI.getAll(), documentsAPI.list()]);
      setLeads(lr.data || []);
      setDocs(dr.data || []);
    } catch (e) { /* silent */ }
  };

  useEffect(() => { loadAll(); }, []);

  const filteredLeads = leads.filter(l =>
    !query || l.name?.toLowerCase().includes(query.toLowerCase()) || l.email?.toLowerCase().includes(query.toLowerCase())
  );

  const handleUpload = async () => {
    if (!selectedLeadId) { toast.error('Selecione um cliente'); return; }
    if (!selectedFile) { toast.error('Selecione um arquivo'); return; }
    setUploading(true);
    try {
      await documentsAPI.upload(selectedLeadId, docType, selectedFile);
      toast.success('Documento enviado!');
      setSelectedFile(null);
      setSelectedLeadId('');
      setOpen(false);
      loadAll();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Erro ao enviar');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId) => {
    if (!window.confirm('Excluir este documento?')) return;
    try {
      await documentsAPI.delete(docId);
      toast.success('Documento excluído');
      loadAll();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Erro ao excluir');
    }
  };

  const handleDownload = (doc) => {
    const token = localStorage.getItem('hauscrm_token');
    fetch(documentsAPI.downloadUrl(doc.id), { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(b => {
        const url = URL.createObjectURL(b);
        const a = document.createElement('a');
        a.href = url;
        a.download = doc.file_name;
        a.click();
        URL.revokeObjectURL(url);
      }).catch(() => toast.error('Erro ao baixar'));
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
                  <Label>Cliente</Label>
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
                  <select className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm" value={docType} onChange={e => setDocType(e.target.value)}>
                    <option>RG</option><option>CPF</option><option>Comprovante de Renda</option><option>Contrato</option><option>Outro</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Arquivo (máx 8MB)</Label>
                  <Input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx" onChange={(e) => setSelectedFile(e.target.files[0])} />
                  {selectedFile && (
                    <div className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg border border-blue-200 text-sm text-blue-700">
                      <FileText className="w-4 h-4" />
                      <span className="flex-1 truncate">{selectedFile.name} ({fmtSize(selectedFile.size)})</span>
                      <button onClick={() => setSelectedFile(null)}><X className="w-4 h-4" /></button>
                    </div>
                  )}
                </div>
                <Button disabled={uploading} className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={handleUpload} data-testid="confirm-upload-btn">
                  {uploading ? 'Enviando...' : 'Enviar'}
                </Button>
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
            <CardContent className="py-12 text-center text-sm text-slate-500">Nenhum cliente encontrado.</CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredLeads.map((l) => {
              const leadDocs = docs.filter(d => d.lead_id === l.id);
              const initials = (l.name || '?').split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
              return (
                <Card key={l.id} className="border border-slate-200 shadow-sm" data-testid={`docs-${l.id}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <button onClick={() => toggle(l.id)} className="flex items-center gap-3 flex-1 min-w-0 text-left hover:opacity-80" data-testid={`toggle-docs-${l.id}`}>
                        {expanded[l.id] ? <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" /> : <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />}
                        <Avatar className="w-10 h-10"><AvatarFallback className="bg-blue-600 text-white text-xs font-semibold">{initials}</AvatarFallback></Avatar>
                        <div className="min-w-0">
                          <CardTitle className="text-base text-slate-900 truncate">{l.name}</CardTitle>
                          <p className="text-xs text-slate-500">{leadDocs.length} documento(s)</p>
                        </div>
                      </button>
                      <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={() => { setSelectedLeadId(l.id); setOpen(true); }} data-testid={`add-doc-${l.id}`}>
                        <Upload className="w-3.5 h-3.5" /> Anexar
                      </Button>
                    </div>
                  </CardHeader>
                  {expanded[l.id] && (
                  <CardContent className="pt-0 pb-4">
                    {leadDocs.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">Nenhum documento enviado ainda</p>
                    ) : (
                      <div className="space-y-2">
                        {leadDocs.map((d) => (
                          <div key={d.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors" data-testid={`doc-${d.id}`}>
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="p-2 bg-white rounded-lg border border-slate-200 flex-shrink-0">
                                <FileText className="w-4 h-4 text-slate-600" strokeWidth={1.8} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-slate-900 truncate">{d.file_name}</p>
                                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                  <Badge className={`text-[10px] px-1.5 py-0 font-medium ${docTypeColors[d.doc_type] || docTypeColors.Outro}`}>{d.doc_type}</Badge>
                                  <span className="text-[11px] text-slate-400">{fmtSize(d.size)}</span>
                                  <span className="text-[11px] text-slate-400">{new Date(d.created_at).toLocaleDateString('pt-BR')}</span>
                                  <span className="text-[11px] text-slate-400">por {d.uploader_name || 'usuário'}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs hover:bg-blue-50 hover:text-blue-600" onClick={() => handleDownload(d)} data-testid={`download-${d.id}`}>
                                <Download className="w-3.5 h-3.5" /> Baixar
                              </Button>
                              <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs text-red-600 hover:bg-red-50" onClick={() => handleDelete(d.id)} data-testid={`delete-doc-${d.id}`}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                  )}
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
