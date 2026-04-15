import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { MapPin, Bed, Bath, Maximize, Heart, Eye } from 'lucide-react';
import { toast } from 'sonner';

const MOCK_PROPERTIES = [
  {
    id: '1',
    name: 'Apartamento Jardins',
    location: 'Jardins, São Paulo',
    price: 'R$ 650.000',
    bedrooms: 3,
    bathrooms: 2,
    area: '85m²',
    type: 'Apartamento',
    status: 'Disponível',
    image: 'https://images.unsplash.com/photo-1638454795595-0a0abf68614d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwyfHxsdXh1cnklMjBtb2Rlcm4lMjBhcGFydG1lbnQlMjBpbnRlcmlvcnxlbnwwfHx8fDE3NzYyOTEzMDB8MA&ixlib=rb-4.1.0&q=85'
  },
  {
    id: '2',
    name: 'Casa Alphaville',
    location: 'Alphaville, Barueri',
    price: 'R$ 1.200.000',
    bedrooms: 4,
    bathrooms: 3,
    area: '250m²',
    type: 'Casa',
    status: 'Disponível',
    image: 'https://images.unsplash.com/photo-1715985160053-d339e8b6eb94?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwzfHxsdXh1cnklMjBtb2Rlcm4lMjBhcGFydG1lbnQlMjBpbnRlcmlvcnxlbnwwfHx8fDE3NzYyOTEzMDB8MA&ixlib=rb-4.1.0&q=85'
  },
  {
    id: '3',
    name: 'Cobertura Moema',
    location: 'Moema, São Paulo',
    price: 'R$ 890.000',
    bedrooms: 3,
    bathrooms: 3,
    area: '120m²',
    type: 'Cobertura',
    status: 'Disponível',
    image: 'https://images.unsplash.com/photo-1638454668466-e8dbd5462f20?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBtb2Rlcm4lMjBhcGFydG1lbnQlMjBpbnRlcmlvcnxlbnwwfHx8fDE3NzYyOTEzMDB8MA&ixlib=rb-4.1.0&q=85'
  },
  {
    id: '4',
    name: 'Apartamento Vila Olímpia',
    location: 'Vila Olímpia, São Paulo',
    price: 'R$ 580.000',
    bedrooms: 2,
    bathrooms: 2,
    area: '70m²',
    type: 'Apartamento',
    status: 'Reservado',
    image: 'https://images.unsplash.com/photo-1638454795595-0a0abf68614d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwyfHxsdXh1cnklMjBtb2Rlcm4lMjBhcGFydG1lbnQlMjBpbnRlcmlvcnxlbnwwfHx8fDE3NzYyOTEzMDB8MA&ixlib=rb-4.1.0&q=85'
  },
  {
    id: '5',
    name: 'Casa Condomínio Fechado',
    location: 'Granja Viana, Cotia',
    price: 'R$ 1.500.000',
    bedrooms: 5,
    bathrooms: 4,
    area: '320m²',
    type: 'Casa',
    status: 'Disponível',
    image: 'https://images.unsplash.com/photo-1715985160053-d339e8b6eb94?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwzfHxsdXh1cnklMjBtb2Rlcm4lMjBhcGFydG1lbnQlMjBpbnRlcmlvcnxlbnwwfHx8fDE3NzYyOTEzMDB8MA&ixlib=rb-4.1.0&q=85'
  },
  {
    id: '6',
    name: 'Apartamento Pinheiros',
    location: 'Pinheiros, São Paulo',
    price: 'R$ 720.000',
    bedrooms: 3,
    bathrooms: 2,
    area: '90m²',
    type: 'Apartamento',
    status: 'Disponível',
    image: 'https://images.unsplash.com/photo-1638454668466-e8dbd5462f20?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NjV8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBtb2Rlcm4lMjBhcGFydG1lbnQlMjBpbnRlcmlvcnxlbnwwfHx8fDE3NzYyOTEzMDB8MA&ixlib=rb-4.1.0&q=85'
  },
];

const PropertyCard = ({ property }) => {
  const [liked, setLiked] = useState(false);

  const handleLike = () => {
    setLiked(!liked);
    toast.success(liked ? 'Removido dos favoritos' : 'Adicionado aos favoritos');
  };

  const getStatusColor = (status) => {
    return status === 'Disponível' 
      ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
      : 'bg-amber-100 text-amber-700 border-amber-200';
  };

  return (
    <Card className="overflow-hidden border-slate-200 hover:border-slate-300 hover:shadow-lg transition-all duration-200 hover:-translate-y-1" data-testid={`property-card-${property.id}`}>
      <div className="relative h-56 overflow-hidden">
        <img 
          src={property.image} 
          alt={property.name}
          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
        />
        <div className="absolute top-4 left-4">
          <Badge className={`${getStatusColor(property.status)} border`}>{property.status}</Badge>
        </div>
        <button
          onClick={handleLike}
          className="absolute top-4 right-4 p-2 bg-white/90 backdrop-blur-sm rounded-full hover:bg-white transition-all duration-200"
          data-testid={`like-btn-${property.id}`}
        >
          <Heart className={`w-5 h-5 ${liked ? 'fill-red-500 text-red-500' : 'text-slate-600'}`} strokeWidth={1.5} />
        </button>
      </div>
      <CardContent className="p-5">
        <div className="mb-3">
          <h3 className="text-lg font-semibold text-slate-900 mb-1">{property.name}</h3>
          <div className="flex items-center gap-1 text-slate-600">
            <MapPin className="w-4 h-4" strokeWidth={1.5} />
            <span className="text-sm">{property.location}</span>
          </div>
        </div>

        <div className="flex items-center gap-4 mb-4 py-3 border-y border-slate-200">
          <div className="flex items-center gap-1.5">
            <Bed className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
            <span className="text-sm text-slate-700">{property.bedrooms}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Bath className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
            <span className="text-sm text-slate-700">{property.bathrooms}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Maximize className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
            <span className="text-sm text-slate-700">{property.area}</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Preço</p>
            <p className="text-2xl font-bold text-emerald-600" style={{ fontFamily: 'Outfit' }}>{property.price}</p>
          </div>
          <Button className="bg-emerald-600 hover:bg-emerald-700 gap-2" data-testid={`view-property-${property.id}`}>
            <Eye className="w-4 h-4" />
            Ver Detalhes
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

const Imoveis = ({ user, onLogout }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');

  const filteredProperties = MOCK_PROPERTIES.filter(property => {
    const matchesSearch = property.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         property.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || property.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="flex h-screen bg-[#FAFAFA]">
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8">
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-2" style={{ fontFamily: 'Outfit' }} data-testid="imoveis-title">
              Imóveis Disponíveis
            </h1>
            <p className="text-sm text-slate-600">Navegue pelo portfólio de propriedades (Integração Órulo - Mockado)</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <Input
              placeholder="Buscar por nome ou localização..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20"
              data-testid="search-properties-input"
            />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="h-10 px-4 rounded-md border border-slate-300 bg-white text-sm min-w-[200px]"
              data-testid="filter-property-type"
            >
              <option value="all">Todos os Tipos</option>
              <option value="Apartamento">Apartamento</option>
              <option value="Casa">Casa</option>
              <option value="Cobertura">Cobertura</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProperties.map(property => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>

          {filteredProperties.length === 0 && (
            <div className="text-center py-16">
              <p className="text-slate-500">Nenhum imóvel encontrado</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Imoveis;