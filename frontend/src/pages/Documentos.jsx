import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { FileText, Upload, Download, Eye, Plus, X } from 'lucide-react';
import { toast } from 'sonner';

const MOCK_DOCUMENTS = [
  {
    id: '1',
    client: 'Maria Santos',
    clientId: '1',
    documents: [
      { name: 'RG.pdf', type: 'RG', size: '1.2 MB', uploadDate: '2025-01-08' },
      { name: 'CPF.pdf', type: 'CPF', size: '850 KB', uploadDate: '2025-01-08' },
      { name: 'Comprovante_Renda.pdf', type: 'Comprovante de Renda', size: '2.1 MB', uploadDate: '2025-01-09' },
    ]
  },
  {
    id: '2',
    client: 'Pedro Oliveira',
    clientId: '2',
    documents: [
      { name: 'RG.pdf', type: 'RG', size: '1.5 MB', uploadDate: '2025-01-07' },
      { name: 'Contrato_Assinado.pdf', type: 'Contrato', size: '3.2 MB', uploadDate: '2025-01-10' },
    ]
  },
];

const Documentos = ({ user, onLogout }) => {
  const [documents, setDocuments] = useState(MOCK_DOCUMENTS);
  const [selectedFile, setSelectedFile] = useState(null);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      toast.success(`Arquivo "${file.name}" selecionado`);
    }
  };

  const handleUpload = () => {
    if (!selectedFile) {
      toast.error('Selecione um arquivo primeiro');
      return;
    }
    toast.success('Documento enviado com sucesso!');
    setSelectedFile(null);
  };

  const getDocTypeColor = (type) => {
    const colors = {
      'RG': 'bg-blue-100 text-blue-700 border-blue-200',
      'CPF': 'bg-purple-100 text-purple-700 border-purple-200',
      'Comprovante de Renda': 'bg-emerald-100 text-emerald-700 border-emerald-200',
      'Contrato': 'bg-amber-100 text-amber-700 border-amber-200',
    };
    return colors[type] || 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="flex h-screen bg-[#FAFAFA]">
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-2" style={{ fontFamily: 'Outfit' }} data-testid="documentos-title">
                Documentos
              </h1>
              <p className="text-sm text-slate-600">Gerencie documentos dos seus clientes</p>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button className="bg-emerald-600 hover:bg-emerald-700 gap-2" data-testid="upload-document-button">
                  <Upload className="w-4 h-4" />
                  Enviar Documento
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Enviar Novo Documento</DialogTitle>
                  <DialogDescription>Faça upload de documentos do cliente</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Cliente</Label>
                    <select className="w-full h-10 px-3 rounded-md border border-slate-300 bg-white text-sm">
                      {documents.map(doc => (
                        <option key={doc.id} value={doc.clientId}>{doc.client}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Tipo de Documento</Label>
                    <select className="w-full h-10 px-3 rounded-md border border-slate-300 bg-white text-sm">
                      <option value="RG">RG</option>
                      <option value="CPF">CPF</option>
                      <option value="Comprovante de Renda">Comprovante de Renda</option>
                      <option value="Contrato">Contrato</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Arquivo</Label>
                    <Input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleFileUpload}
                      className="border-slate-300"
                    />
                    {selectedFile && (
                      <div className="flex items-center gap-2 p-2 bg-emerald-50 rounded-md border border-emerald-200">
                        <FileText className="w-4 h-4 text-emerald-600" />
                        <span className="text-sm text-emerald-700 flex-1">{selectedFile.name}</span>
                        <button onClick={() => setSelectedFile(null)}>
                          <X className="w-4 h-4 text-emerald-600" />
                        </button>
                      </div>
                    )}
                  </div>
                  <Button className="w-full bg-emerald-600 hover:bg-emerald-700" onClick={handleUpload}>
                    Enviar Arquivo
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-6">
            {documents.map((clientDocs) => (
              <Card key={clientDocs.id} className="border-slate-200" data-testid={`client-docs-${clientDocs.id}`}>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Avatar className="w-12 h-12">
                      <AvatarImage src={`https://i.pravatar.cc/150?u=${clientDocs.id}`} />
                      <AvatarFallback className="bg-emerald-600 text-white">{clientDocs.client.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg text-slate-900">{clientDocs.client}</CardTitle>
                      <p className="text-sm text-slate-600">{clientDocs.documents.length} documento(s)</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {clientDocs.documents.map((doc, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-all duration-200">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-emerald-50 rounded-lg">
                            <FileText className="w-5 h-5 text-emerald-600" strokeWidth={1.5} />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900">{doc.name}</p>
                            <div className="flex items-center gap-3 mt-1">
                              <Badge className={`${getDocTypeColor(doc.type)} border text-xs`}>{doc.type}</Badge>
                              <span className="text-xs text-slate-500">{doc.size}</span>
                              <span className="text-xs text-slate-500">{new Date(doc.uploadDate).toLocaleDateString('pt-BR')}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="ghost" className="h-8 gap-2 hover:bg-blue-50 hover:text-blue-600" data-testid={`view-doc-${idx}`}>
                            <Eye className="w-4 h-4" />
                            Ver
                          </Button>
                          <Button size="sm" variant="ghost" className="h-8 gap-2 hover:bg-emerald-50 hover:text-emerald-600" data-testid={`download-doc-${idx}`}>
                            <Download className="w-4 h-4" />
                            Baixar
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
      </main>
    </div>
  );
};

export default Documentos;