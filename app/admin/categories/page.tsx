'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Tag, Plus, Search, ChevronRight, Edit2, Trash2,
  FolderOpen, Folder, X, Check, AlertCircle, Layers,
  ChevronDown, ArrowUpDown,
} from 'lucide-react';
import { apiClient } from '../../../src/api/apiClient';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Categorie {
  id: number;
  libelle: string;
  description: string;
  categorie_parent: number | null;
  ordre: number;
  chemin: string;
}

interface CategorieFormData {
  libelle: string;
  description: string;
  categorie_parent: number | null;
  ordre: number;
}

const FORM_EMPTY: CategorieFormData = {
  libelle: '',
  description: '',
  categorie_parent: null,
  ordre: 0,
};

// ─── Composant principal ───────────────────────────────────────────────────────

export default function GestionCategories() {
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<'libelle' | 'ordre'>('ordre');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  // Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Categorie | null>(null);
  const [form, setForm] = useState<CategorieFormData>(FORM_EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Suppression
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Expand rows (sous-catégories)
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await apiClient.get<{ results: Categorie[] } | Categorie[]>(
        '/catalogue/categories/'
      );
      const list = Array.isArray(data) ? data : data.results;
      setCategories(list);
    } catch {
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCategories(); }, []);

  // ── Filtrage / tri ─────────────────────────────────────────────────────────

  const filtered = useMemo(() => {
    let list = [...categories];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        c => c.libelle.toLowerCase().includes(q) || c.chemin.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      const va = a[sortField];
      const vb = b[sortField];
      const cmp = typeof va === 'string'
        ? va.localeCompare(vb as string)
        : (va as number) - (vb as number);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [categories, search, sortField, sortDir]);

  // Racines + enfants
  const racines = filtered.filter(c => c.categorie_parent === null);
  const enfantsDe = (id: number) => filtered.filter(c => c.categorie_parent === id);

  // ── Drawer helpers ─────────────────────────────────────────────────────────

  const openCreate = () => {
    setEditTarget(null);
    setForm(FORM_EMPTY);
    setFormError('');
    setDrawerOpen(true);
  };

  const openEdit = (cat: Categorie) => {
    setEditTarget(cat);
    setForm({
      libelle: cat.libelle,
      description: cat.description,
      categorie_parent: cat.categorie_parent,
      ordre: cat.ordre,
    });
    setFormError('');
    setDrawerOpen(true);
  };

  const closeDrawer = () => { setDrawerOpen(false); setEditTarget(null); };

  const handleSave = async () => {
    if (!form.libelle.trim()) { setFormError('Le libellé est requis.'); return; }
    setSaving(true);
    setFormError('');
    try {
      if (editTarget) {
        await apiClient.patch(`/catalogue/categories/${editTarget.id}/`, form);
      } else {
        await apiClient.post('/catalogue/categories/', form);
      }
      await fetchCategories();
      closeDrawer();
    } catch (e: any) {
      setFormError(e?.message ?? 'Une erreur est survenue.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await apiClient.delete(`/catalogue/categories/${id}/`);
      setCategories(prev => prev.filter(c => c.id !== id));
    } catch (e: any) {
      alert(e?.message ?? 'Impossible de supprimer cette catégorie.');
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const toggleExpand = (id: number) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSort = (field: 'libelle' | 'ordre') => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  // ── Stats ──────────────────────────────────────────────────────────────────

  const stats = useMemo(() => ({
    total: categories.length,
    racines: categories.filter(c => c.categorie_parent === null).length,
    sousCategories: categories.filter(c => c.categorie_parent !== null).length,
  }), [categories]);

  // ── Render ligne ───────────────────────────────────────────────────────────

  const renderRow = (cat: Categorie, depth = 0) => {
    const enfants = enfantsDe(cat.id);
    const hasChildren = enfants.length > 0;
    const expanded = expandedIds.has(cat.id);

    return (
      <div key={cat.id}>
        <div
          className={`
            flex items-center gap-3 px-5 py-3
            border-b border-[#1a3a6a]/20 last:border-0
            hover:bg-blue-500/[0.04] transition-colors duration-150 group
          `}
          style={{ paddingLeft: `${1.25 + depth * 1.5}rem` }}
        >
          {/* Icône expand / indent */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {hasChildren ? (
              <button
                onClick={() => toggleExpand(cat.id)}
                className="w-5 h-5 flex items-center justify-center text-blue-400/40 hover:text-blue-300 transition-colors"
              >
                <ChevronRight
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${expanded ? 'rotate-90' : ''}`}
                />
              </button>
            ) : (
              <span className="w-5" />
            )}
            {depth === 0
              ? <FolderOpen className="w-4 h-4 text-blue-400/50 flex-shrink-0" />
              : <Folder className="w-3.5 h-3.5 text-blue-300/40 flex-shrink-0" />
            }
          </div>

          {/* Libellé */}
          <div className="flex-1 min-w-0">
            <p className={`font-medium text-sm leading-tight truncate ${depth === 0 ? 'text-white' : 'text-blue-100/70'}`}>
              {cat.libelle}
            </p>
            {cat.description && (
              <p className="text-xs text-blue-400/40 truncate mt-0.5">{cat.description}</p>
            )}
          </div>

          {/* Chemin hiérarchique */}
          <div className="hidden md:block flex-shrink-0 max-w-[200px]">
            <span className="text-xs text-blue-400/40 font-mono truncate block">{cat.chemin}</span>
          </div>

          {/* Badge sous-cats */}
          {hasChildren && (
            <span className="flex-shrink-0 text-[10px] font-medium text-blue-300/60 bg-blue-500/10 border border-blue-500/10 px-2 py-0.5 rounded-md">
              {enfants.length} sous-cat.
            </span>
          )}

          {/* Ordre */}
          <span className="flex-shrink-0 w-8 text-center text-xs text-blue-400/30 font-mono">
            {cat.ordre}
          </span>

          {/* Actions */}
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => openEdit(cat)}
              title="Modifier"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-blue-400/50 hover:text-blue-300 hover:bg-blue-500/15 border border-transparent hover:border-blue-500/20 transition-all"
            >
              <Edit2 className="w-3 h-3" />
            </button>
            {confirmDeleteId === cat.id ? (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleDelete(cat.id)}
                  disabled={deletingId === cat.id}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-red-300 bg-red-500/15 border border-red-500/20 transition-all disabled:opacity-50"
                >
                  <Check className="w-3 h-3" />
                </button>
                <button
                  onClick={() => setConfirmDeleteId(null)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-blue-400/50 hover:text-blue-300 hover:bg-blue-500/10 transition-all"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDeleteId(cat.id)}
                title="Supprimer"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-red-400/40 hover:text-red-300 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Enfants récursifs */}
        {hasChildren && expanded && (
          <div className="border-l border-blue-500/10 ml-[2.5rem]">
            {enfants.map(e => renderRow(e, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  // ── JSX principal ──────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen p-6 space-y-6">

      {/* En-tête */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-xs font-medium text-blue-400/50 uppercase tracking-widest mb-1">
            Catalogue / Catégories
          </p>
          <h1 className="text-3xl font-bold text-white">Gestion des Catégories</h1>
          <p className="text-sm text-blue-300/40 mt-1">
            Arborescence de classification des articles
          </p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-all duration-150 shadow-lg shadow-blue-900/30"
        >
          <Plus className="w-4 h-4" />
          Nouvelle catégorie
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total catégories', value: stats.total, icon: Layers, color: 'blue' },
          { label: 'Catégories racines', value: stats.racines, icon: FolderOpen, color: 'emerald' },
          { label: 'Sous-catégories', value: stats.sousCategories, icon: Folder, color: 'amber' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-xl border border-[#1a3a6a]/30 bg-[#0a1628]/60 px-4 py-3 flex items-center gap-3"
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0
              ${color === 'blue' ? 'bg-blue-500/10 border border-blue-500/20' : ''}
              ${color === 'emerald' ? 'bg-emerald-500/10 border border-emerald-500/20' : ''}
              ${color === 'amber' ? 'bg-amber-500/10 border border-amber-500/20' : ''}
            `}>
              <Icon className={`w-4 h-4
                ${color === 'blue' ? 'text-blue-400' : ''}
                ${color === 'emerald' ? 'text-emerald-400' : ''}
                ${color === 'amber' ? 'text-amber-400' : ''}
              `} />
            </div>
            <div>
              <p className="text-xl font-bold text-white leading-none">{loading ? '—' : value}</p>
              <p className="text-[11px] text-blue-400/50 mt-0.5">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Barre de recherche */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/40" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher par libellé ou chemin…"
          className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-[#0a1628]/80 border border-[#1a3a6a]/40 text-white text-sm placeholder:text-blue-400/30 focus:outline-none focus:border-blue-500/50 transition-colors"
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-400/40 hover:text-blue-300 transition-colors">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-[#1a3a6a]/30 bg-[#0a1628]/60 overflow-hidden">

        {/* Header tableau */}
        <div className="flex items-center gap-3 px-5 py-2.5 border-b border-[#1a3a6a]/30 bg-[#071020]/40">
          <span className="w-5" />
          <span className="w-4" />
          <button
            onClick={() => toggleSort('libelle')}
            className="flex-1 flex items-center gap-1.5 text-[11px] font-semibold text-blue-400/50 uppercase tracking-widest hover:text-blue-300 transition-colors text-left"
          >
            Libellé
            <ArrowUpDown className="w-3 h-3" />
          </button>
          <span className="hidden md:block flex-shrink-0 w-[200px] text-[11px] font-semibold text-blue-400/50 uppercase tracking-widest">
            Chemin
          </span>
          <span className="w-20" />
          <button
            onClick={() => toggleSort('ordre')}
            className="w-8 flex items-center justify-center gap-1 text-[11px] font-semibold text-blue-400/50 uppercase tracking-widest hover:text-blue-300 transition-colors"
          >
            <ArrowUpDown className="w-3 h-3" />
          </button>
          <span className="w-[72px]" />
        </div>

        {/* Corps */}
        {loading ? (
          <div className="py-16 flex flex-col items-center gap-3 text-blue-400/30">
            <div className="w-6 h-6 rounded-full border-2 border-blue-500/30 border-t-blue-400 animate-spin" />
            <span className="text-sm">Chargement…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 flex flex-col items-center gap-3">
            <Tag className="w-10 h-10 text-blue-400/20" />
            <p className="text-sm text-blue-400/40">
              {search ? 'Aucun résultat pour cette recherche.' : 'Aucune catégorie créée.'}
            </p>
            {!search && (
              <button onClick={openCreate} className="text-xs text-blue-400 hover:text-blue-300 underline underline-offset-2 transition-colors">
                Créer la première catégorie
              </button>
            )}
          </div>
        ) : (
          <div>
            {racines.length > 0
              ? racines.map(c => renderRow(c, 0))
              : filtered.map(c => renderRow(c, 0))
            }
          </div>
        )}
      </div>

      {/* ── Drawer Création / Édition ──────────────────────────────────────── */}

      {/* Overlay */}
      {drawerOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity"
          onClick={closeDrawer}
        />
      )}

      {/* Panel */}
      <div
        className={`
          fixed top-0 right-0 h-full w-full max-w-md z-50
          bg-[#070f1f] border-l border-[#1a3a6a]/40
          transform transition-transform duration-300 ease-out
          flex flex-col
          ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}
        `}
      >
        {/* Header drawer */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#1a3a6a]/30">
          <div>
            <h2 className="text-lg font-bold text-white">
              {editTarget ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
            </h2>
            <p className="text-xs text-blue-400/40 mt-0.5">
              {editTarget ? `ID #${editTarget.id} · ${editTarget.chemin}` : 'Ajouter une catégorie au catalogue'}
            </p>
          </div>
          <button
            onClick={closeDrawer}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-blue-400/50 hover:text-blue-300 hover:bg-blue-500/10 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body drawer */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

          {/* Libellé */}
          <div>
            <label className="block text-xs font-semibold text-blue-400/60 uppercase tracking-widest mb-2">
              Libellé <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={form.libelle}
              onChange={e => setForm(f => ({ ...f, libelle: e.target.value }))}
              placeholder="Ex : Robes, Chaussures…"
              className="w-full px-4 py-2.5 rounded-xl bg-[#0a1628] border border-[#1a3a6a]/40 text-white text-sm placeholder:text-blue-400/25 focus:outline-none focus:border-blue-500/60 transition-colors"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-blue-400/60 uppercase tracking-widest mb-2">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="Description optionnelle…"
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl bg-[#0a1628] border border-[#1a3a6a]/40 text-white text-sm placeholder:text-blue-400/25 focus:outline-none focus:border-blue-500/60 transition-colors resize-none"
            />
          </div>

          {/* Catégorie parente */}
          <div>
            <label className="block text-xs font-semibold text-blue-400/60 uppercase tracking-widest mb-2">
              Catégorie parente
            </label>
            <div className="relative">
              <select
                value={form.categorie_parent ?? ''}
                onChange={e => setForm(f => ({ ...f, categorie_parent: e.target.value ? Number(e.target.value) : null }))}
                className="w-full px-4 py-2.5 rounded-xl bg-[#0a1628] border border-[#1a3a6a]/40 text-white text-sm focus:outline-none focus:border-blue-500/60 transition-colors appearance-none"
              >
                <option value="">— Aucune (catégorie racine)</option>
                {categories
                  .filter(c => !editTarget || c.id !== editTarget.id)
                  .map(c => (
                    <option key={c.id} value={c.id}>{c.chemin}</option>
                  ))
                }
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/40 pointer-events-none" />
            </div>
          </div>

          {/* Ordre */}
          <div>
            <label className="block text-xs font-semibold text-blue-400/60 uppercase tracking-widest mb-2">
              Ordre d'affichage
            </label>
            <input
              type="number"
              min={0}
              value={form.ordre}
              onChange={e => setForm(f => ({ ...f, ordre: Number(e.target.value) }))}
              className="w-full px-4 py-2.5 rounded-xl bg-[#0a1628] border border-[#1a3a6a]/40 text-white text-sm focus:outline-none focus:border-blue-500/60 transition-colors"
            />
            <p className="text-[11px] text-blue-400/30 mt-1.5">
              Les catégories sont triées par ordre croissant dans le menu.
            </p>
          </div>

          {/* Erreur */}
          {formError && (
            <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {formError}
            </div>
          )}
        </div>

        {/* Footer drawer */}
        <div className="px-6 py-4 border-t border-[#1a3a6a]/30 flex gap-3">
          <button
            onClick={closeDrawer}
            className="flex-1 py-2.5 rounded-xl border border-[#1a3a6a]/40 text-blue-400/60 text-sm font-medium hover:text-blue-300 hover:border-blue-500/30 transition-all"
          >
            Annuler
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {saving ? (
              <><div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> Enregistrement…</>
            ) : (
              <><Check className="w-4 h-4" /> {editTarget ? 'Enregistrer' : 'Créer'}</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}