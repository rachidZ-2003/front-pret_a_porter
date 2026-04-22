'use client';

import { useEffect, useState } from 'react';
import { Search, Printer, QrCode, Package, Filter } from 'lucide-react';
import { apiClient } from '../../../src/api/apiClient';

// ─── Types ────────────────────────────────────────────────────────────────
interface Declinaison {
  id: number;
  article: number;
  taille: string;
  coloris: string;
  code_barres: string;
  qr_code_data_url: string;
  stock_actuel: number;
  actif: boolean;
  prix_effectif: string;
  designation_article?: string; // sera ajouté après enrichissement
}

interface Article {
  id: number;
  designation: string;
  reference: string;
}

// ─── Composant principal ──────────────────────────────────────────────────
export default function EtiquettesPage() {
  const [declinaisons, setDeclinaisons] = useState<Declinaison[]>([]);
  const [filtered, setFiltered] = useState<Declinaison[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [articles, setArticles] = useState<Map<number, Article>>(new Map());

  // Chargement des déclinaisons + articles associés
  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Récupérer toutes les déclinaisons actives
        const decRes = await apiClient.get<{ results: Declinaison[] }>(
          '/catalogue/declinaisons/?actif=true&page_size=1000'
        );
        const decs = decRes.results || decRes;

        // 2. Récupérer tous les articles pour enrichir les noms
        const artRes = await apiClient.get<{ results: Article[] }>(
          '/catalogue/articles/?actif=true&page_size=1000'
        );
        const arts = artRes.results || artRes;
        const artMap = new Map<number, Article>();
        arts.forEach(art => artMap.set(art.id, art));

        // 3. Enrichir les déclinaisons avec le nom de l'article
        const enriched = decs.map(dec => ({
          ...dec,
          designation_article: artMap.get(dec.article)?.designation || 'Article inconnu',
        }));

        setDeclinaisons(enriched);
        setFiltered(enriched);
        setArticles(artMap);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Filtrage par recherche (designation article, taille, coloris, code barres)
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFiltered(declinaisons);
      return;
    }
    const q = searchTerm.toLowerCase();
    const filteredList = declinaisons.filter(
      (d) =>
        d.designation_article?.toLowerCase().includes(q) ||
        d.taille.toLowerCase().includes(q) ||
        d.coloris.toLowerCase().includes(q) ||
        d.code_barres.toLowerCase().includes(q)
    );
    setFiltered(filteredList);
  }, [searchTerm, declinaisons]);

  // Impression globale
  const handlePrint = () => {
    window.print();
  };

  // Impression d'un QR seul (ouvre l'image dans un nouvel onglet puis imprime)
  const printSingleQr = (qrDataUrl: string, title: string) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Veuillez autoriser les popups pour imprimer');
      return;
    }
    printWindow.document.write(`
      <html>
        <head><title>${title}</title></head>
        <body style="display:flex; justify-content:center; align-items:center; height:100vh; margin:0;">
          <img src="${qrDataUrl}" style="max-width:200px; max-height:200px;" />
          <p style="text-align:center; font-family:sans-serif;">${title}</p>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
    printWindow.close();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-400 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 pb-8">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Étiquettes & QR codes</h1>
          <p className="text-blue-400/70 text-sm">
            {filtered.length} déclinaison(s) disponible(s) – cliquez sur un QR pour l’imprimer
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-white text-sm font-medium transition"
          >
            <Printer className="w-4 h-4" /> Imprimer toute la page
          </button>
        </div>
      </div>

      {/* Barre de recherche */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/40" />
        <input
          type="text"
          placeholder="Rechercher par article, taille, couleur ou code-barres..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0a1628]/80 border border-[#1a3a6a]/40 text-white placeholder:text-blue-400/30 focus:outline-none focus:border-blue-500/60"
        />
      </div>

      {/* Grille des QR codes */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center text-blue-400/30">Aucune déclinaison trouvée</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map((dec) => (
            <div
              key={dec.id}
              className="bg-[#0a1930]/90 border border-[#1a3a60] rounded-2xl p-4 flex flex-col items-center text-center hover:shadow-lg transition group"
            >
              {/* QR code image (cliquable pour impression) */}
              <button
                onClick={() =>
                  printSingleQr(dec.qr_code_data_url, `${dec.designation_article} - ${dec.taille} ${dec.coloris}`)
                }
                className="cursor-pointer mb-3 hover:scale-105 transition"
              >
                <img
                  src={dec.qr_code_data_url}
                  alt={`QR ${dec.code_barres}`}
                  className="w-32 h-32 bg-white p-2 rounded-xl shadow-md"
                />
              </button>
              {/* Infos produit */}
              <p className="font-semibold text-white text-sm line-clamp-2">{dec.designation_article}</p>
              <p className="text-blue-400/60 text-xs mt-1">
                {dec.taille} / {dec.coloris}
              </p>
              <p className="font-mono text-[10px] text-blue-400/40 mt-2 break-all">{dec.code_barres}</p>
              <div className="flex items-center gap-1 mt-2 text-emerald-400/70 text-xs">
                <Package className="w-3 h-3" /> Stock: {dec.stock_actuel}
              </div>
              <button
                onClick={() => printSingleQr(dec.qr_code_data_url, `${dec.designation_article} - ${dec.taille} ${dec.coloris}`)}
                className="mt-3 flex items-center gap-1 text-xs text-blue-400 hover:text-white border border-blue-400/30 rounded-lg px-2 py-1 transition"
              >
                <Printer className="w-3 h-3" /> Imprimer l’étiquette
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}