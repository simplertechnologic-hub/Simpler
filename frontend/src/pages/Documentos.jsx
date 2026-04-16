import React, { useState } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FileText, Upload, Download, Eye, X } from 'lucide-react';
import { toast } from 'sonner';

const MOCK_DOCUMENTS = [
  {
    id: '1', client: 'Maria Santos', initials: 'MS',
    documents: [
      { name: 'RG.pdf', type: 'RG', size: '1.2 MB', date: '07/01/2025' },
      { name: 'CPF.pdf', type: 'CPF', size: '850 KB', date: '07/01/2025' },
      { name: 'Comprovante_Renda.pdf', type: 'Comprovante de Renda', size: '2.1 MB', date: '08/01/2025' },
    ]
  },
  {
    id: '2', client: 'Pedro Oliveira', initials: 'PO',
    documents: [
      { name: 'RG.pdf', type: 'RG', size: '1.5 MB', date: '07/01/2025' },
      { name: 'Contrato_Assinado.pdf', type: 'Contrato', size: '3.2 MB', date: '10/01/2025' },
    ]
  },
];

const docTypeColors = {
  'RG': 'bg-blue-100 text-blue-700',
  'CPF': 'bg-purple-100 text-purple-700',
  'Comprovante de Renda': 'bg-emerald-100 text-emerald-700',
  'Contrato': 'bg-amber-100 text-amber-700',
};

const Documentos = ({ user, onLogout }) => {
  const [selectedFile, setSelectedFile] = useState(null);

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="documentos-title">Documentos</h1>
            <p className="text-sm text-slate-500 mt-0.5">Gerencie documentos dos clientes</p>
          </div>
          <Dialog>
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
                  <select className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm">
                    {MOCK_DOCUMENTS.map(d => <option key={d.id}>{d.client}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Tipo</Label>
                  <select className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm">
                    <option>RG</option><option>CPF</option><option>Comprovante de Renda</option><option>Contrato</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Arquivo</Label>
                  <Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => { setSelectedFile(e.target.files[0]); }} />
                  {selectedFile && (
                    <div className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg border border-blue-200 text-sm text-blue-700">
                      <FileText className="w-4 h-4" />
                      <span className="flex-1 truncate">{selectedFile.name}</span>
                      <button onClick={() => setSelectedFile(null)}><X className="w-4 h-4" /></button>
                    </div>
                  )}
                </div>
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={() => { toast.success('Documento enviado!'); setSelectedFile(null); }}>Enviar</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-4">
          {MOCK_DOCUMENTS.map((clientDocs) => (
            <Card key={clientDocs.id} className="border border-slate-200 shadow-sm" data-testid={`docs-${clientDocs.id}`}>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarFallback className="bg-blue-600 text-white text-xs font-semibold">{clientDocs.initials}</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-base text-slate-900">{clientDocs.client}</CardTitle>
                    <p className="text-xs text-slate-500">{clientDocs.documents.length} documento(s)</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="space-y-2">
                  {clientDocs.documents.map((doc, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white rounded-lg border border-slate-200">
                          <FileText className="w-4 h-4 text-slate-600" strokeWidth={1.8} />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">{doc.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge className={`text-[10px] px-1.5 py-0 font-medium ${docTypeColors[doc.type] || 'bg-slate-100 text-slate-600'}`}>{doc.type}</Badge>
                            <span className="text-[11px] text-slate-400">{doc.size}</span>
                            <span className="text-[11px] text-slate-400">{doc.date}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs hover:bg-blue-50 hover:text-blue-600">
                          <Eye className="w-3.5 h-3.5" /> Ver
                        </Button>
                        <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-xs hover:bg-blue-50 hover:text-blue-600">
                          <Download className="w-3.5 h-3.5" /> Baixar
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
};

export default Documentos;
