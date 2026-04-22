'use client';

import { useState } from 'react';
import {
  Package,
  BarChart3,
  Receipt,
  Truck,
  Download,
  Loader2,
} from 'lucide-react';
import { apiClient } from '../../../src/api/apiClient';

// ─── Types ──────────────────────────────────────────────────────────────
interface ArticleExport {
  id: number;
  reference: string;
  designation: string;
  marque: { nom: string } | null;
  categorie: { libelle: string } | null;
  prix_vente_ttc: number;
  actif: boolean;
  declinaisons?: any[];
}

interface DeclinaisonStock {
  id: number;
  article: number;
  article_designation?: string;
  taille: string;
  coloris: string;
  code_barres: string;
  stock_actuel: number;
  stock_minimum: number;
  en_alerte_stock: boolean;
  prix_effectif: number;
}

interface VenteExport {
  id: number;
  numero_bon: string;
  date_heure: string;
  total_ttc: number;
  client_nom: string | null;
  vendeur_nom: string;
  statut_display: string;
  lignes?: any[];
}

interface MouvementStock {
  id: number;
  date_heure: string;
  declinaison_info: {
    article: string;
    taille: string;
    coloris: string;
  };
  quantite: number;
  motif: string;
  utilisateur_nom: string;
  quantite_avant: number;
  quantite_apres: number;
}

// ─── Composant principal ──────────────────────────────────────────────────
export default function ExportPage() {
  const [loading, setLoading] = useState<'catalogue' | 'stock' | 'ventes' | 'reappro' | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 1. Exporter le catalogue produits
  const exportCatalogue = async () => {
    setLoading('catalogue');
    setError(null);
    try {
      const res = await apiClient.get<{ results: ArticleExport[] }>('/catalogue/articles/?page_size=1000');
      const articles = res.results || res;
      const data = articles.map((a) => ({
        ID: a.id,
        Référence: a.reference,
        Désignation: a.designation,
        Marque: a.marque?.nom ?? '',
        Catégorie: a.categorie?.libelle ?? '',
        'Prix TTC': a.prix_vente_ttc,
        Actif: a.actif ? 'Oui' : 'Non',
        'Nb déclinaisons': a.declinaisons?.length ?? 0,
      }));
      downloadCSV(data, 'catalogue_produits.csv');
    } catch (err) {
      console.error(err);
      setError('Erreur lors de l’export du catalogue');
    } finally {
      setLoading(null);
    }
  };

  // 2. Exporter l'état du stock (déclinaisons)
  const exportStock = async () => {
    setLoading('stock');
    try {
      const res = await apiClient.get<{ results: DeclinaisonStock[] }>('/catalogue/declinaisons/?page_size=1000');
      const declinaisons = res.results || res;
      const data = declinaisons.map((d) => ({
        ID: d.id,
        Article: (d as any).article_designation || (d as any).article?.designation || '',
        Taille: d.taille,
        Coloris: d.coloris,
        'Code barres': d.code_barres,
        'Stock actuel': d.stock_actuel,
        'Stock min': d.stock_minimum,
        Alerte: d.en_alerte_stock ? 'Oui' : 'Non',
        'Prix effectif': d.prix_effectif,
      }));
      downloadCSV(data, 'etat_stock.csv');
    } catch (err) {
      console.error(err);
      setError('Erreur lors de l’export du stock');
    } finally {
      setLoading(null);
    }
  };

  // 3. Exporter les ventes
  const exportVentes = async () => {
    setLoading('ventes');
    try {
      const res = await apiClient.get<{ results: VenteExport[] }>('/ventes/ventes/?page_size=1000');
      const ventes = res.results || res;
      const data = ventes.map((v) => ({
        'N° bon': v.numero_bon,
        Date: new Date(v.date_heure).toLocaleString('fr-FR'),
        'Total TTC': v.total_ttc,
        Client: v.client_nom ?? 'Anonyme',
        Vendeur: v.vendeur_nom,
        'Nb articles': v.lignes?.reduce((s, l) => s + l.quantite, 0) ?? 0,
        Statut: v.statut_display,
      }));
      downloadCSV(data, 'rapport_ventes.csv');
    } catch (err) {
      console.error(err);
      setError('Erreur lors de l’export des ventes');
    } finally {
      setLoading(null);
    }
  };

  // 4. Exporter les réapprovisionnements (mouvements de stock type "entree")
  const exportReappro = async () => {
    setLoading('reappro');
    try {
      const res = await apiClient.get<{ results: MouvementStock[] }>(
        '/catalogue/mouvements-stock/?type=entree&page_size=1000'
      );
      const mouvements = res.results || res;
      const data = mouvements.map((m) => ({
        Date: new Date(m.date_heure).toLocaleString('fr-FR'),
        Déclinaison: `${m.declinaison_info?.article ?? ''} (${m.declinaison_info?.taille ?? ''} / ${m.declinaison_info?.coloris ?? ''})`,
        Quantité: m.quantite,
        Motif: m.motif,
        Utilisateur: m.utilisateur_nom,
        'Stock avant': m.quantite_avant,
        'Stock après': m.quantite_apres,
      }));
      downloadCSV(data, 'reapprovisionnements.csv');
    } catch (err) {
      console.error(err);
      setError('Erreur lors de l’export des réapprovisionnements');
    } finally {
      setLoading(null);
    }
  };

  // Téléchargement CSV
  const downloadCSV = (data: any[], filename: string) => {
    if (!data.length) {
      alert('Aucune donnée à exporter');
      return;
    }
    const headers = Object.keys(data[0]);
    const rows = data.map(row =>
      headers.map(h => JSON.stringify(row[h] ?? '', replacer).replace(/,/g, ';')).join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const replacer = (key: string, value: any) => (value === null ? '' : value);

  const cards = [
    {
      id: 'catalogue',
      title: 'Catalogue produits',
      description: 'Exporte tous les articles avec leurs références, prix et catégories.',
      icon: Package,
      color: 'blue',
      onClick: exportCatalogue,
    },
    {
      id: 'stock',
      title: 'État du stock',
      description: 'Liste des déclinaisons avec stock actuel, seuil d’alerte et prix.',
      icon: BarChart3,
      color: 'emerald',
      onClick: exportStock,
    },
    {
      id: 'ventes',
      title: 'Rapport des ventes',
      description: 'Toutes les ventes enregistrées (numéro, date, total, client).',
      icon: Receipt,
      color: 'amber',
      onClick: exportVentes,
    },
    {
      id: 'reappro',
      title: 'Réapprovisionnements',
      description: 'Mouvements de stock entrants (achats, retours fournisseurs, corrections).',
      icon: Truck,
      color: 'purple',
      onClick: exportReappro,
    },
  ];

  const colorClasses = {
    blue: 'border-blue-500/20 hover:border-blue-500/40 bg-blue-500/5',
    emerald: 'border-emerald-500/20 hover:border-emerald-500/40 bg-emerald-500/5',
    amber: 'border-amber-500/20 hover:border-amber-500/40 bg-amber-500/5',
    purple: 'border-purple-500/20 hover:border-purple-500/40 bg-purple-500/5',
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Exporter les données</h1>
        <p className="text-blue-400/70 text-sm mt-1">Générez des fichiers CSV pour analyser votre activité</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          const isLoading = loading === card.id;
          return (
            <button
              key={card.id}
              onClick={card.onClick}
              disabled={isLoading}
              className={`
                relative group rounded-2xl border p-6 text-left transition-all
                ${colorClasses[card.color as keyof typeof colorClasses]}
                hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer
              `}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorClasses[card.color as keyof typeof colorClasses].split(' ')[0]} bg-opacity-30`}>
                  <Icon className="w-5 h-5 text-current" />
                </div>
                {isLoading && <Loader2 className="w-5 h-5 animate-spin text-blue-400" />}
              </div>
              <h3 className="text-lg font-semibold text-white mb-1">{card.title}</h3>
              <p className="text-xs text-blue-400/60 leading-relaxed">{card.description}</p>
              <div className="mt-4 flex items-center text-xs font-medium text-blue-400/70 group-hover:text-blue-300">
                <Download className="w-3.5 h-3.5 mr-1" /> Exporter en CSV
              </div>
            </button>
          );
        })}
      </div>

      
    </div>
  );
}