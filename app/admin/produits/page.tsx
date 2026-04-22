'use client';
import { useState } from 'react';
import { Plus, Search, Filter, Package2, TrendingUp, AlertTriangle, Archive } from 'lucide-react';
import ProduitsTable from './components/ProduitsTable';
import ProduitModal from './components/ProduitModal';

export default function ProduitsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [produitToEdit, setProduitToEdit] = useState<any>(null);

  const handleEdit = (produit: any) => {
    setProduitToEdit(produit);
    setModalOpen(true);
  };

  const handleAdd = () => {
    setProduitToEdit(null);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setProduitToEdit(null);
  };

  return (
    
    <div className="min-h-screen bg-[#050e1d] text-white">
      {/* Fond décoratif */}
      <div className="bg-image" />
      
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-[600px] h-[600px] rounded-full bg-blue-600/5 blur-3xl" />
        <div className="absolute top-1/2 -left-60 w-[500px] h-[500px] rounded-full bg-indigo-600/5 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] rounded-full bg-cyan-600/4 blur-3xl" />
        {/* Grille subtile */}
       
      </div>

      <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-16">

        {/* ── HEADER ── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="space-y-1">
            {/* Fil d'ariane */}
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-blue-500/70 font-mono">
              Catalogue / Produits
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-none">
              Gestion des Produits
            </h1>
            <p className="text-blue-400/50 text-sm mt-1">
              Catalogue complet · articles, déclinaisons &amp; stocks
            </p>
          </div>

          <button
            onClick={handleAdd}
            className="
              group relative overflow-hidden
              bg-blue-600 hover:bg-blue-500
              text-white font-semibold
              px-6 py-3.5 rounded-2xl
              flex items-center gap-2.5
              shadow-[0_0_30px_rgba(59,130,246,0.3)]
              hover:shadow-[0_0_40px_rgba(59,130,246,0.5)]
              transition-all duration-300
              self-start sm:self-auto
            "
          >
            {/* Shimmer */}
            <span className="absolute inset-0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            <Plus className="w-4 h-4" />
            Nouveau produit
          </button>
        </div>

        {/* ── STATS CARDS ── */}
        <StatsRow />

        {/* ── BARRE DE RECHERCHE + FILTRES ── */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500/50 w-4 h-4 pointer-events-none" />
            <input
              type="text"
              placeholder="Rechercher par référence, désignation, marque..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="
                w-full
                bg-[#0b1e3a]/80 backdrop-blur-sm
                border border-[#1a3a6a]/60
                hover:border-blue-500/40
                focus:border-blue-500/70 focus:ring-1 focus:ring-blue-500/20
                text-white placeholder:text-blue-400/30
                rounded-2xl pl-11 pr-5 py-3.5
                transition-all duration-200 outline-none
                text-sm
              "
            />
          </div>

          <button className="
            px-5 py-3.5
            bg-[#0b1e3a]/80 backdrop-blur-sm
            border border-[#1a3a6a]/60
            hover:border-blue-500/40 hover:bg-[#0f2850]
            rounded-2xl text-blue-400/70 hover:text-blue-300
            flex items-center gap-2.5
            transition-all duration-200
            text-sm font-medium
            whitespace-nowrap
          ">
            <Filter className="w-4 h-4" />
            Filtres
          </button>
        </div>

        {/* ── TABLEAU ── */}
        <ProduitsTable
          searchTerm={searchTerm}
          onEdit={handleEdit}
        />
      </div>

      {/* ── MODAL ── */}
      <ProduitModal
        isOpen={modalOpen}
        onClose={handleCloseModal}
        produitToEdit={produitToEdit}
      />
    </div>
  );
}

/* ── Composant Stats ── */
function StatsRow() {
  const stats = [
    {
      label: 'Total produits',
      value: '—',
      icon: Package2,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/20',
    },
    {
      label: 'Produits actifs',
      value: '—',
      icon: TrendingUp,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/20',
    },
    {
      label: 'Alertes stock',
      value: '—',
      icon: AlertTriangle,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/20',
    },
    {
      label: 'Hors stock',
      value: '—',
      icon: Archive,
      color: 'text-red-400',
      bg: 'bg-red-500/10',
      border: 'border-red-500/20',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className={`
              ${stat.bg} ${stat.border}
              border rounded-2xl p-4
              backdrop-blur-sm
              flex items-center gap-3
            `}
          >
            <div className={`${stat.bg} ${stat.border} border rounded-xl p-2.5 flex-shrink-0`}>
              <Icon className={`w-4 h-4 ${stat.color}`} />
            </div>
            <div>
              <p className="text-white font-bold text-xl leading-none">{stat.value}</p>
              <p className="text-blue-400/60 text-xs mt-0.5">{stat.label}</p>
            </div>
          </div>
        );
      })}
      
    </div>
  );
}