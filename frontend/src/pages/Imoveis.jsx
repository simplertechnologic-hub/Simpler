import React, { useState } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { MapPin, Bed, Bath, Maximize, Heart, Eye, Search } from 'lucide-react';
import { toast } from 'sonner';

const MOCK_PROPERTIES = [
  { id: '1', name: 'Residencial Parque das Flores', location: 'Jardins, São Paulo', price: 'R$ 650.000', bedrooms: 3, bathrooms: 2, area: '85m²', type: 'Apartamento', status: 'Disponível', image: 'https://images.unsplash.com/photo-1638454795595-0a0abf68614d?w=600&h=400&fit=crop' },
  { id: '2', name: 'Edifício Aurora', location: 'Alphaville, Barueri', price: 'R$ 1.200.000', bedrooms: 4, bathrooms: 3, area: '250m²', type: 'Casa', status: 'Disponível', image: 'https://images.unsplash.com/photo-1715985160053-d339e8b6eb94?w=600&h=400&fit=crop' },
  { id: '3', name: 'Condomínio Vista Verde', location: 'Moema, São Paulo', price: 'R$ 890.000', bedrooms: 3, bathrooms: 3, area: '120m²', type: 'Cobertura', status: 'Disponível', image: 'https://images.unsplash.com/photo-1638454668466-e8dbd5462f20?w=600&h=400&fit=crop' },
  { id: '4', name: 'Apt Vila Olímpia', location: 'Vila Olímpia, São Paulo', price: 'R$ 580.000', bedrooms: 2, bathrooms: 2, area: '70m²', type: 'Apartamento', status: 'Reservado', image: 'https://images.unsplash.com/photo-1638454795595-0a0abf68614d?w=600&h=400&fit=crop' },
  { id: '5', name: 'Casa Granja Viana', location: 'Granja Viana, Cotia', price: 'R$ 1.500.000', bedrooms: 5, bathrooms: 4, area: '320m²', type: 'Casa', status: 'Disponível', image: 'https://images.unsplash.com/photo-1715985160053-d339e8b6eb94?w=600&h=400&fit=crop' },
  { id: '6', name: 'Apt Pinheiros', location: 'Pinheiros, São Paulo', price: 'R$ 720.000', bedrooms: 3, bathrooms: 2, area: '90m²', type: 'Apartamento', status: 'Disponível', image: 'https://images.unsplash.com/photo-1638454668466-e8dbd5462f20?w=600&h=400&fit=crop' },
];

const Imoveis = ({ user, onLogout }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [likedIds, setLikedIds] = useState([]);

  const toggleLike = (id) => {
    setLikedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    toast.success(likedIds.includes(id) ? 'Removido dos favoritos' : 'Adicionado aos favoritos');
  };

  const filtered = MOCK_PROPERTIES.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || p.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="imoveis-title">Imóveis Disponíveis</h1>
          <p className="text-sm text-slate-500 mt-0.5">Portfólio de propriedades (Integração Órulo)</p>
        </div>

        <div className="flex flex-wrap gap-3 mb-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input placeholder="Buscar por nome ou localização..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-white border-slate-200" data-testid="search-properties" />
          </div>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm" data-testid="filter-type">
            <option value="all">Todos os Tipos</option>
            <option value="Apartamento">Apartamento</option>
            <option value="Casa">Casa</option>
            <option value="Cobertura">Cobertura</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(property => (
            <Card key={property.id} className="overflow-hidden border border-slate-200 shadow-sm hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5" data-testid={`property-${property.id}`}>
              <div className="relative h-48 overflow-hidden">
                <img src={property.image} alt={property.name} className="w-full h-full object-cover transition-transform duration-300 hover:scale-105" />
                <div className="absolute top-3 left-3">
                  <Badge className={`text-[10px] px-2 py-0.5 font-semibold ${property.status === 'Disponível' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{property.status}</Badge>
                </div>
                <button onClick={() => toggleLike(property.id)} className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-sm rounded-full hover:bg-white transition-all" data-testid={`like-${property.id}`}>
                  <Heart className={`w-4 h-4 ${likedIds.includes(property.id) ? 'fill-red-500 text-red-500' : 'text-slate-500'}`} strokeWidth={1.8} />
                </button>
              </div>
              <CardContent className="p-4">
                <h3 className="text-sm font-semibold text-slate-900 mb-1">{property.name}</h3>
                <div className="flex items-center gap-1 text-slate-500 mb-3">
                  <MapPin className="w-3.5 h-3.5" strokeWidth={1.8} />
                  <span className="text-xs">{property.location}</span>
                </div>
                <div className="flex items-center gap-3 mb-3 py-2.5 border-y border-slate-100">
                  <div className="flex items-center gap-1"><Bed className="w-3.5 h-3.5 text-slate-400" /><span className="text-xs text-slate-600">{property.bedrooms}</span></div>
                  <div className="flex items-center gap-1"><Bath className="w-3.5 h-3.5 text-slate-400" /><span className="text-xs text-slate-600">{property.bathrooms}</span></div>
                  <div className="flex items-center gap-1"><Maximize className="w-3.5 h-3.5 text-slate-400" /><span className="text-xs text-slate-600">{property.area}</span></div>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-lg font-bold text-blue-600">{property.price}</p>
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 h-8 text-xs"><Eye className="w-3.5 h-3.5" /> Detalhes</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
};

export default Imoveis;
