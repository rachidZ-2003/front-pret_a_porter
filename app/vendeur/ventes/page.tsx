'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Barcode, ShoppingCart, Trash2, Search, Check, X,
  Plus, Minus, Package, AlertCircle, ChevronDown,
  CreditCard, Banknote, Smartphone, Receipt, History,
  User, Tag, Printer,
} from 'lucide-react';
import { apiClient } from '../../../src/api/apiClient';
import BarcodeScanner from './components/BarcodeScanner';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Article {
  id: number;
  reference: string;
  designation: string;
  prix_vente_ttc: number;
  photo: string | null;
  categorie: { id: number; libelle: string } | null;
  marque: { id: number; nom: string } | null;
  declinaisons: Declinaison[];
}

interface Declinaison {
  id: number;
  taille: string;
  coloris: string;
  code_barres: string;
  stock_actuel: number;
  prix_effectif: number;
  actif: boolean;
}

interface LignePanier {
  declinaison: Declinaison;
  article: Article;
  quantite: number;
}

interface Client {
  id: number;
  nom: string;
  prenom: string;
  telephone: string;
  points_fidelite: number;
  niveau_fidelite: string;
}

interface VenteHistorique {
  id: number;
  numero_bon: string;
  date_heure: string;
  total_ttc: number;
  client_nom: string;
  vendeur_nom: string;
  statut_display: string;
}

const MODES_PAIEMENT = [
  { key: 'especes', label: 'Espèces', icon: Banknote },
  { key: 'carte', label: 'Carte', icon: CreditCard },
  { key: 'mobile_money', label: 'Mobile Money', icon: Smartphone },
  { key: 'avoir', label: 'Avoir', icon: Tag },
];

export default function GestionVentes() {
  const [activeTab, setActiveTab] = useState<'pos' | 'historique'>('pos');

  // Articles catalogue
  const [articles, setArticles] = useState<Article[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(false);
  const [searchArticle, setSearchArticle] = useState('');
  const [categorieFiltre, setCategorieFiltre] = useState<number | null>(null);
  const [categories, setCategories] = useState<{ id: number; libelle: string }[]>([]);

  // Article sélectionné → choix déclinaison
  const [articleSelectionne, setArticleSelectionne] = useState<Article | null>(null);
  const [declinaisonSelectionnee, setDeclinaisonSelectionnee] = useState<Declinaison | null>(null);

  // Panier
  const [panier, setPanier] = useState<LignePanier[]>([]);

  // Client
  const [client, setClient] = useState<Client | null>(null);
  const [searchClient, setSearchClient] = useState('');
  const [clientResults, setClientResults] = useState<Client[]>([]);
  const [showClientSearch, setShowClientSearch] = useState(false);

  // Session & paiement
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [modePaiement, setModePaiement] = useState<string>('especes');
  const [montantRecu, setMontantRecu] = useState('');
  const [showPaiement, setShowPaiement] = useState(false);
  const [validating, setValidating] = useState(false);
  const [venteSuccess, setVenteSuccess] = useState<string | null>(null);

  // Scanner modal
  const [showScanner, setShowScanner] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanning, setScanning] = useState(false);

  // Historique
  const [historique, setHistorique] = useState<VenteHistorique[]>([]);
  const [loadingHistorique, setLoadingHistorique] = useState(false);
  const [searchHistorique, setSearchHistorique] = useState('');

  // ── Init ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    fetchArticles();
    fetchCategories();
    ensureSession();
  }, []);

  useEffect(() => {
    if (activeTab === 'historique') fetchHistorique();
  }, [activeTab]);

  // ── Session ─────────────────────────────────────────────────────────────────
  const ensureSession = async () => {
    try {
      const res = await apiClient.get<any>('/ventes/sessions-caisse/');
      const list = Array.isArray(res) ? res : res.results ?? [];
      const open = list.find((s: any) => s.statut === 'ouverte');
      if (open) { setSessionId(open.id); return; }
      const newS = await apiClient.post<any>('/ventes/sessions-caisse/', {
        caisse: 1, fond_caisse: 0,
      });
      setSessionId(newS.id ?? newS.pk);
    } catch { /* session sera null, bloquera la validation */ }
  };

  // ── Catalogue ───────────────────────────────────────────────────────────────
  const fetchArticles = async () => {
    setLoadingArticles(true);
    try {
      const res = await apiClient.get<any>('/catalogue/articles/?actif=true');
      const list = Array.isArray(res) ? res : res.results ?? [];
      setArticles(list);
    } catch { setArticles([]); }
    finally { setLoadingArticles(false); }
  };

  const fetchCategories = async () => {
    try {
      const res = await apiClient.get<any>('/catalogue/categories/');
      const list = Array.isArray(res) ? res : res.results ?? [];
      setCategories(list);
    } catch { setCategories([]); }
  };

  const articlesFiltres = useMemo(() => {
    let list = articles;
    if (categorieFiltre) list = list.filter(a => a.categorie?.id === categorieFiltre);
    if (searchArticle.trim()) {
      const q = searchArticle.toLowerCase();
      list = list.filter(a =>
        a.designation.toLowerCase().includes(q) ||
        a.reference.toLowerCase().includes(q) ||
        a.marque?.nom.toLowerCase().includes(q)
      );
    }
    return list;
  }, [articles, searchArticle, categorieFiltre]);

  // ── Sélection article / déclinaison ─────────────────────────────────────────
  const selectArticle = (art: Article) => {
    setArticleSelectionne(art);
    setDeclinaisonSelectionnee(null);
    const dispo = art.declinaisons.filter(d => d.actif && d.stock_actuel > 0);
    if (dispo.length === 1) setDeclinaisonSelectionnee(dispo[0]);
  };

  const ajouterAuPanier = () => {
    if (!articleSelectionne || !declinaisonSelectionnee) return;
    setPanier(prev => {
      const exists = prev.find(l => l.declinaison.id === declinaisonSelectionnee.id);
      if (exists) {
        return prev.map(l =>
          l.declinaison.id === declinaisonSelectionnee.id
            ? { ...l, quantite: Math.min(l.quantite + 1, declinaisonSelectionnee.stock_actuel) }
            : l
        );
      }
      return [...prev, { declinaison: declinaisonSelectionnee, article: articleSelectionne, quantite: 1 }];
    });
    setArticleSelectionne(null);
    setDeclinaisonSelectionnee(null);
  };

  const updateQte = (decId: number, delta: number) => {
    setPanier(prev => prev
      .map(l => l.declinaison.id === decId
        ? { ...l, quantite: Math.max(1, Math.min(l.quantite + delta, l.declinaison.stock_actuel)) }
        : l
      )
    );
  };

  const retirerDuPanier = (decId: number) => setPanier(prev => prev.filter(l => l.declinaison.id !== decId));

  // ── Scanner (caméra) ───────────────────────────────────────────────────────
  const openScanner = () => {
    setShowScanner(true);
    setScanError('');
  };

  const handleScanFromCamera = async (code: string) => {
    setScanning(true);
    setScanError('');
    try {
      const dec = await apiClient.get<any>(`/catalogue/declinaisons/par-code-barres/?code_barres=${code}`);
      const art = articles.find(a => a.declinaisons.some(d => d.id === dec.id));
      if (!art) {
        const artRes = await apiClient.get<any>(`/catalogue/articles/${dec.article}/`);
        if (dec.stock_actuel <= 0) { setScanError('Stock épuisé.'); return; }
        setPanier(prev => {
          const exists = prev.find(l => l.declinaison.id === dec.id);
          if (exists) return prev.map(l => l.declinaison.id === dec.id ? { ...l, quantite: l.quantite + 1 } : l);
          return [...prev, { declinaison: dec, article: artRes, quantite: 1 }];
        });
      } else {
        const decFull = art.declinaisons.find(d => d.id === dec.id) ?? dec;
        if (decFull.stock_actuel <= 0) { setScanError('Stock épuisé.'); return; }
        setPanier(prev => {
          const exists = prev.find(l => l.declinaison.id === decFull.id);
          if (exists) return prev.map(l => l.declinaison.id === decFull.id ? { ...l, quantite: l.quantite + 1 } : l);
          return [...prev, { declinaison: decFull, article: art, quantite: 1 }];
        });
      }
      setShowScanner(false);
    } catch {
      setScanError('Code-barres inconnu.');
    } finally {
      setScanning(false);
    }
  };

  // ── Client ───────────────────────────────────────────────────────────────────
  const rechercherClient = async (terme: string) => {
    if (terme.length < 3) { setClientResults([]); return; }
    try {
      const res = await apiClient.get<any>(`/clients/clients/?search=${terme}`);
      setClientResults(Array.isArray(res) ? res : res.results ?? []);
    } catch { setClientResults([]); }
  };

  // ── Totaux ───────────────────────────────────────────────────────────────────
  const totalTTC = useMemo(() =>
    panier.reduce((s, l) => s + l.declinaison.prix_effectif * l.quantite, 0),
    [panier]
  );
  const monnaieRendue = useMemo(() => {
    const recu = parseFloat(montantRecu) || 0;
    return Math.max(0, recu - totalTTC);
  }, [montantRecu, totalTTC]);

  // ── Validation ───────────────────────────────────────────────────────────────
  const validerVente = async () => {
    if (!sessionId || panier.length === 0) return;
    setValidating(true);
    try {
      const payload = {
        session_caisse_id: sessionId,
        client_id: client?.id ?? null,
        lignes: panier.map(l => ({
          declinaison: l.declinaison.id,
          quantite: l.quantite,
          remise_ligne: 0,
        })),
        paiements: [{
          mode_paiement: modePaiement,
          montant: parseFloat(montantRecu) || totalTTC,
          reference: '',
        }],
      };
      const vente = await apiClient.post<any>('/ventes/ventes/', payload);
      setVenteSuccess(vente.numero_bon);
      setPanier([]);
      setClient(null);
      setShowPaiement(false);
      setMontantRecu('');
      window.location.reload();
    } catch (e: any) {
      alert(e?.message ?? 'Erreur lors de la validation.');
    } finally {
      setValidating(false);
    }
  };

  // ── Historique ───────────────────────────────────────────────────────────────
  const fetchHistorique = async () => {
    setLoadingHistorique(true);
    try {
      const res = await apiClient.get<any>('/ventes/ventes/');
      setHistorique(Array.isArray(res) ? res : res.results ?? []);
    } catch { setHistorique([]); }
    finally { setLoadingHistorique(false); }
  };

  const historiqueFiltré = useMemo(() => {
    if (!searchHistorique.trim()) return historique;
    const q = searchHistorique.toLowerCase();
    return historique.filter(v =>
      v.numero_bon.toLowerCase().includes(q) ||
      v.client_nom?.toLowerCase().includes(q)
    );
  }, [historique, searchHistorique]);

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen p-6 space-y-5">
      {/* En-tête */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs font-medium text-blue-400/50 uppercase tracking-widest mb-0.5">
            Ventes / POS
          </p>
          <h1 className="text-3xl font-bold text-white">Point de Vente</h1>
        </div>
        <div className="flex bg-[#0a1628] rounded-xl p-1 border border-[#1a3a6a]/30">
          {[
            { key: 'pos', label: 'Nouvelle vente', icon: ShoppingCart },
            { key: 'historique', label: 'Historique', icon: History },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as any)}
              className={`px-5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all ${
                activeTab === key ? 'bg-blue-600 text-white' : 'text-blue-300/60 hover:text-blue-200'
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* ONGLET POS */}
      {activeTab === 'pos' && (
        <div className="grid grid-cols-12 gap-5 items-start">
          {/* Colonne gauche : catalogue */}
          <div className="col-span-12 lg:col-span-7 space-y-4">
            {/* Barre de recherche + scan */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/40" />
                <input
                  type="text"
                  value={searchArticle}
                  onChange={e => setSearchArticle(e.target.value)}
                  placeholder="Rechercher un article, référence, marque…"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0a1628]/80 border border-[#1a3a6a]/40 text-white text-sm placeholder:text-blue-400/30 focus:outline-none focus:border-blue-500/60"
                />
              </div>
              <button
                onClick={openScanner}
                className="px-4 py-2.5 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-300 hover:bg-blue-600/30 text-sm font-medium flex items-center gap-2 cursor-pointer"
              >
                <Barcode className="w-4 h-4" /> Scanner
              </button>
            </div>

            {/* Filtres catégories (inchangé) */}
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => setCategorieFiltre(null)} className={`px-3 py-1 rounded-lg text-xs font-medium ${!categorieFiltre ? 'bg-blue-600 text-white' : 'bg-[#0a1628] border border-[#1a3a6a]/30 text-blue-400/60 hover:text-blue-300'}`}>Tous</button>
              {categories.slice(0, 8).map(cat => (
                <button key={cat.id} onClick={() => setCategorieFiltre(cat.id === categorieFiltre ? null : cat.id)} className={`px-3 py-1 rounded-lg text-xs font-medium ${categorieFiltre === cat.id ? 'bg-blue-600 text-white' : 'bg-[#0a1628] border border-[#1a3a6a]/30 text-blue-400/60 hover:text-blue-300'}`}>{cat.libelle}</button>
              ))}
            </div>

            {/* Grille articles (inchangée) */}
            <div className="rounded-2xl border border-[#1a3a6a]/30 bg-[#0a1628]/60 overflow-hidden">
              {loadingArticles ? (
                <div className="py-16 flex items-center justify-center gap-3 text-blue-400/30">
                  <div className="w-5 h-5 rounded-full border-2 border-blue-500/30 border-t-blue-400 animate-spin" /> Chargement…
                </div>
              ) : articlesFiltres.length === 0 ? (
                <div className="py-16 flex flex-col items-center gap-2 text-blue-400/30">
                  <Package className="w-10 h-10" />
                  <p className="text-sm">Aucun article trouvé</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-0 divide-x divide-y divide-[#1a3a6a]/20">
                  {articlesFiltres.map(article => {
                    const declisDispo = article.declinaisons.filter(d => d.actif && d.stock_actuel > 0);
                    const stockTotal = declisDispo.reduce((s, d) => s + d.stock_actuel, 0);
                    const horsStock = stockTotal === 0;
                    const selected = articleSelectionne?.id === article.id;
                    return (
                      <button key={article.id} onClick={() => !horsStock && selectArticle(article)} disabled={horsStock} className={`relative p-3 text-left flex flex-col gap-2 transition-all group ${horsStock ? 'opacity-40 cursor-not-allowed' : 'hover:bg-blue-500/[0.06] cursor-pointer'} ${selected ? 'bg-blue-500/10 ring-1 ring-inset ring-blue-500/30' : ''}`}>
                        <div className="w-full aspect-square rounded-xl overflow-hidden bg-blue-500/5 border border-[#1a3a6a]/20 flex items-center justify-center">
                          {article.photo ? <img src={article.photo} alt={article.designation} className="w-full h-full object-cover" /> : <Package className="w-8 h-8 text-blue-400/20" />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-white text-xs leading-tight truncate">{article.designation}</p>
                          <p className="text-[10px] text-blue-400/40 truncate mt-0.5">{article.marque?.nom ?? article.reference}</p>
                          <p className="text-sm font-bold text-emerald-400 mt-1">{Number(article.prix_vente_ttc).toLocaleString('fr-FR', { maximumFractionDigits: 0 })}&nbsp;<span className="text-[10px] text-emerald-400/50 ml-0.5 font-normal">Franc CFA</span></p>
                        </div>
                        <span className={`absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded-md ${horsStock ? 'bg-red-500/15 text-red-400 border border-red-500/20' : stockTotal <= 5 ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10'}`}>{horsStock ? '0' : stockTotal}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Panel déclinaisons (inchangé) */}
            {articleSelectionne && (
              <div className="rounded-2xl border border-blue-500/30 bg-blue-500/[0.04] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div><p className="font-semibold text-white">{articleSelectionne.designation}</p><p className="text-xs text-blue-400/50">{articleSelectionne.reference}</p></div>
                  <button onClick={() => setArticleSelectionne(null)} className="text-blue-400/40 hover:text-blue-300"><X className="w-4 h-4" /></button>
                </div>
                <p className="text-xs text-blue-400/50 uppercase tracking-wide font-semibold">Choisir la variante (taille / coloris)</p>
                <div className="flex flex-wrap gap-2">
                  {articleSelectionne.declinaisons.filter(d => d.actif).map(dec => {
                    const selected = declinaisonSelectionnee?.id === dec.id;
                    const horsStock = dec.stock_actuel <= 0;
                    return (
                      <button key={dec.id} onClick={() => !horsStock && setDeclinaisonSelectionnee(dec)} disabled={horsStock} className={`px-3 py-2 rounded-xl border text-xs font-medium transition-all ${horsStock ? 'opacity-30 cursor-not-allowed border-[#1a3a6a]/20 text-blue-400/30' : ''} ${selected && !horsStock ? 'bg-blue-600 border-blue-500 text-white' : ''} ${!selected && !horsStock ? 'border-[#1a3a6a]/40 text-blue-300/70 hover:border-blue-500/40 hover:text-blue-200' : ''}`}>
                        <span className="font-semibold">{dec.taille}</span>{dec.coloris && <span className="text-[10px] opacity-70 ml-1">· {dec.coloris}</span>}<span className={`ml-1.5 text-[9px] ${horsStock ? '' : selected ? 'text-blue-200/70' : 'text-blue-400/40'}`}>({dec.stock_actuel})</span>
                      </button>
                    );
                  })}
                </div>
                <button onClick={ajouterAuPanier} disabled={!declinaisonSelectionnee} className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-40">
                  <Plus className="w-4 h-4" /> Ajouter au panier{declinaisonSelectionnee && <span className="text-blue-200/70 font-normal text-xs"> — {Number(declinaisonSelectionnee.prix_effectif).toLocaleString('fr-FR', { maximumFractionDigits: 0 })}&nbsp;Franc CFA</span>}
                </button>
              </div>
            )}
          </div>

          {/* Colonne droite : panier + paiement (inchangé) */}
          <div className="col-span-12 lg:col-span-5 space-y-4">
            {venteSuccess && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm">
                <Check className="w-4 h-4" /><div><p className="font-semibold">Vente validée !</p><p className="text-xs text-emerald-300/70">Bon n° {venteSuccess}</p></div>
                <button onClick={() => setVenteSuccess(null)} className="ml-auto"><X className="w-4 h-4" /></button>
              </div>
            )}
            {/* Client */}
            <div className="rounded-2xl border border-[#1a3a6a]/30 bg-[#0a1628]/60 overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1a3a6a]/20 flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-400/60 uppercase tracking-wide flex items-center gap-2"><User className="w-3.5 h-3.5" /> Client</span>
                {client ? <button onClick={() => setClient(null)} className="text-red-400/50 hover:text-red-300"><X className="w-3.5 h-3.5" /></button> : <button onClick={() => setShowClientSearch(v => !v)} className="text-xs text-blue-400 hover:text-blue-300">+ Associer</button>}
              </div>
              {client ? (
                <div className="px-4 py-2.5 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center"><User className="w-4 h-4 text-blue-400/60" /></div>
                  <div><p className="text-sm font-medium text-white">{client.prenom} {client.nom}</p><p className="text-xs text-blue-400/40">{client.telephone} · {client.points_fidelite} pts</p></div>
                </div>
              ) : showClientSearch ? (
                <div className="p-3 space-y-2">
                  <input type="text" value={searchClient} onChange={e => { setSearchClient(e.target.value); rechercherClient(e.target.value); }} placeholder="Téléphone, nom…" className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/30 text-white text-sm" />
                  {clientResults.map(c => <button key={c.id} onClick={() => { setClient(c); setShowClientSearch(false); setSearchClient(''); setClientResults([]); }} className="w-full text-left px-3 py-2 rounded-xl hover:bg-blue-500/10 text-sm text-blue-200">{c.prenom} {c.nom} · <span className="text-blue-400/50 text-xs">{c.telephone}</span></button>)}
                </div>
              ) : <div className="px-4 py-2.5 text-xs text-blue-400/30">Vente anonyme</div>}
            </div>

            {/* Panier (inchangé) */}
            <div className="rounded-2xl border border-[#1a3a6a]/30 bg-[#0a1628]/60 overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1a3a6a]/20 flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-400/60 uppercase tracking-wide flex items-center gap-2"><ShoppingCart className="w-3.5 h-3.5" /> Panier {panier.length > 0 && <span className="bg-blue-500/20 text-blue-300 text-[10px] px-1.5 py-0.5 rounded-md font-bold">{panier.length}</span>}</span>
                {panier.length > 0 && <button onClick={() => setPanier([])} className="text-xs text-red-400/50 hover:text-red-300 flex items-center gap-1"><Trash2 className="w-3 h-3" /> Vider</button>}
              </div>
              {panier.length === 0 ? (
                <div className="py-10 flex flex-col items-center gap-2 text-blue-400/20"><ShoppingCart className="w-8 h-8" /><p className="text-xs">Sélectionnez un article dans le catalogue</p></div>
              ) : (
                <div className="max-h-[280px] overflow-y-auto divide-y divide-[#1a3a6a]/15">
                  {panier.map(ligne => (
                    <div key={ligne.declinaison.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-blue-500/[0.03] group">
                      <div className="w-9 h-9 rounded-lg overflow-hidden bg-blue-500/5 border border-[#1a3a6a]/20 flex items-center justify-center">{ligne.article.photo ? <img src={ligne.article.photo} alt="" className="w-full h-full object-cover" /> : <Package className="w-4 h-4 text-blue-400/20" />}</div>
                      <div className="flex-1 min-w-0"><p className="text-xs font-medium text-white truncate">{ligne.article.designation}</p><p className="text-[10px] text-blue-400/40">{ligne.declinaison.taille} · {ligne.declinaison.coloris}</p></div>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => updateQte(ligne.declinaison.id, -1)} className="w-6 h-6 rounded-lg bg-[#1a3a6a]/30 text-blue-300/70 hover:text-white"><Minus className="w-3 h-3" /></button>
                        <span className="w-6 text-center text-sm font-mono text-white">{ligne.quantite}</span>
                        <button onClick={() => updateQte(ligne.declinaison.id, +1)} className="w-6 h-6 rounded-lg bg-[#1a3a6a]/30 text-blue-300/70 hover:text-white"><Plus className="w-3 h-3" /></button>
                      </div>
                      <div className="text-right w-20 flex-shrink-0"><p className="text-sm font-semibold text-white">{(ligne.declinaison.prix_effectif * ligne.quantite).toLocaleString('fr-FR')}</p><p className="text-[9px] text-blue-400/30">Franc CFA</p></div>
                      <button onClick={() => retirerDuPanier(ligne.declinaison.id)} className="text-red-400/30 hover:text-red-400 opacity-0 group-hover:opacity-100"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                </div>
              )}
              {panier.length > 0 && (
                <div className="px-4 py-3 border-t border-[#1a3a6a]/20 bg-[#071020]/50 flex items-center justify-between">
                  <span className="text-xs text-blue-400/50 uppercase tracking-wide font-semibold">Total TTC</span>
                  <div className="text-right"><span className="text-2xl font-bold text-white">{Number(totalTTC).toLocaleString('fr-FR')}</span><span className="text-xs text-blue-400/40 ml-1">Franc CFA</span></div>
                </div>
              )}
            </div>

            {/* Paiement (inchangé) */}
            {panier.length > 0 && !showPaiement && <button onClick={() => setShowPaiement(true)} className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2"><Receipt className="w-4 h-4" /> Passer au paiement · {totalTTC.toLocaleString('fr-FR')} Franc CFA</button>}
            {showPaiement && (
              <div className="rounded-2xl border border-[#1a3a6a]/30 bg-[#0a1628]/60 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#1a3a6a]/20 flex items-center justify-between"><span className="text-xs font-semibold text-blue-400/60 uppercase tracking-wide flex items-center gap-2"><CreditCard className="w-3.5 h-3.5" /> Paiement</span><button onClick={() => setShowPaiement(false)}><X className="w-4 h-4" /></button></div>
                <div className="p-4 space-y-4">
                  <div><p className="text-[10px] font-semibold text-blue-400/50 uppercase tracking-wide mb-2">Mode</p><div className="grid grid-cols-2 gap-2">{MODES_PAIEMENT.map(({ key, label, icon: Icon }) => <button key={key} onClick={() => setModePaiement(key)} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium ${modePaiement === key ? 'bg-blue-600 border-blue-500 text-white' : 'border-[#1a3a6a]/30 text-blue-400/60 hover:text-blue-300 hover:border-blue-500/30'}`}><Icon className="w-3.5 h-3.5" /> {label}</button>)}</div></div>
                  <div><p className="text-[10px] font-semibold text-blue-400/50 uppercase tracking-wide mb-2">Montant reçu</p><input type="number" value={montantRecu} onChange={e => setMontantRecu(e.target.value)} placeholder={totalTTC.toLocaleString('fr-FR')} className="w-full px-4 py-2.5 rounded-xl bg-[#071020] border border-[#1a3a6a]/30 text-white text-lg font-mono text-right" /></div>
                  {modePaiement === 'especes' && monnaieRendue > 0 && <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20"><span className="text-xs text-amber-400/70 font-medium">Monnaie à rendre</span><span className="text-lg font-bold text-amber-400">{monnaieRendue.toLocaleString('fr-FR')} Franc CFA</span></div>}
                  <button onClick={validerVente} disabled={validating || !sessionId} className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50">{validating ? <><div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> Validation…</> : <><Check className="w-4 h-4" /> Confirmer la vente</>}</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ONGLET HISTORIQUE (inchangé) */}
      {activeTab === 'historique' && (
        <div className="space-y-4">
          <div className="relative"><Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/40" /><input type="text" value={searchHistorique} onChange={e => setSearchHistorique(e.target.value)} placeholder="Rechercher par numéro ou client…" className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0a1628]/80 border border-[#1a3a6a]/40 text-white text-sm" /></div>
          <div className="rounded-2xl border border-[#1a3a6a]/30 bg-[#0a1628]/60 overflow-hidden">
            <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr] px-5 py-2.5 border-b border-[#1a3a6a]/30 text-[11px] font-semibold text-blue-400/50 uppercase tracking-widest"><span>Bon</span><span>Client</span><span>Vendeur</span><span className="text-right">Total</span><span className="text-center">Statut</span></div>
            {loadingHistorique ? (
              <div className="py-16 flex items-center justify-center gap-3 text-blue-400/30"><div className="w-5 h-5 rounded-full border-2 border-blue-500/30 border-t-blue-400 animate-spin" /></div>
            ) : historiqueFiltré.length === 0 ? (
              <div className="py-12 text-center text-sm text-blue-400/30">Aucune vente trouvée</div>
            ) : (
              historiqueFiltré.map(vente => (
                <div key={vente.id} className="grid grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] px-5 py-3 border-b border-[#1a3a6a]/15 last:border-0 hover:bg-blue-500/[0.04]">
                  <div><p className="font-mono text-xs text-blue-300/70 bg-blue-500/10 px-2 py-0.5 rounded-lg border border-blue-500/10 inline-block">{vente.numero_bon}</p><p className="text-[10px] text-blue-400/30 mt-0.5">{new Date(vente.date_heure).toLocaleDateString('fr-FR', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}</p></div>
                  <span className="text-sm text-blue-400/60 self-center">{vente.client_nom ?? '—'}</span>
                  <span className="text-sm text-blue-400/60 self-center">{vente.vendeur_nom}</span>
                  <span className="text-sm font-semibold text-emerald-400 self-center text-right">{Number(vente.total_ttc).toLocaleString('fr-FR')} &nbsp;<span className="text-[10px] text-emerald-400/40 ml-0.5">Franc CFA</span></span>
                  <div className="text-center self-center">
                    <span className={`text-[10px] font-semibold px-2 py-1 rounded-lg border ${vente.statut_display === 'Validée' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>{vente.statut_display}</span>
                    <div className="text-center self-center">
                      <button onClick={() => window.open(`http://localhost:8000/api/ventes/ventes/${vente.id}/ticket/`, '_blank')} className="inline-flex items-center gap-2 cursor-pointer px-3 py-2 text-sm font-medium text-blue-400 hover:bg-blue-500/10 border border-blue-400/30 rounded-lg transition"><Printer className="w-4 h-4" /><span>Ticket</span></button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODAL SCANNER (nouveau, utilise la caméra) */}
      {showScanner && (
        <BarcodeScanner
          onScan={handleScanFromCamera}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
}