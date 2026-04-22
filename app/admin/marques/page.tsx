'use client';
import { useState, useEffect, useMemo } from 'react';
import {
  Tag,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Check,
  AlertCircle,
  ArrowUpDown,
} from 'lucide-react';
import { apiClient, tokenStorage } from '../../../src/api/apiClient';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Marque {
  id: number;
  nom: string;
  logo: string | null;
  description: string;
}

interface MarqueFormData {
  nom: string;
  description: string;
  logoFile: File | null;
}

const FORM_EMPTY: MarqueFormData = {
  nom: '',
  description: '',
  logoFile: null,
};

// ─── Composant principal ───────────────────────────────────────────────────────
export default function GestionMarques() {
  const [marques, setMarques] = useState<Marque[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  // Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Marque | null>(null);
  const [form, setForm] = useState<MarqueFormData>(FORM_EMPTY);
  const [previewLogo, setPreviewLogo] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Suppression avec modal de confirmation
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Marque | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // ── API Base (identique à apiClient) ───────────────────────────────────────
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api';

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchMarques = async () => {
    try {
      setLoading(true);
      const data = await apiClient.get<{ results: Marque[] } | Marque[]>('/catalogue/marques/');
      const list = Array.isArray(data) ? data : data.results;
      setMarques(list);
    } catch {
      setMarques([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarques();
  }, []);

  // ── Filtrage / tri ─────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...marques];

    // Recherche
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (m) =>
          m.nom.toLowerCase().includes(q) ||
          (m.description || '').toLowerCase().includes(q)
      );
    }

    // Tri par nom
    list.sort((a, b) => {
      const cmp = a.nom.localeCompare(b.nom);
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [marques, search, sortDir]);

  // ── Drawer helpers ─────────────────────────────────────────────────────────
  const openCreate = () => {
    setEditTarget(null);
    setForm(FORM_EMPTY);
    setPreviewLogo(null);
    setFormError('');
    setDrawerOpen(true);
  };

  const openEdit = (marque: Marque) => {
    setEditTarget(marque);
    setForm({
      nom: marque.nom,
      description: marque.description,
      logoFile: null,
    });
    setPreviewLogo(marque.logo);
    setFormError('');
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditTarget(null);
    setPreviewLogo(null);
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setForm((f) => ({ ...f, logoFile: file }));
      setPreviewLogo(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    if (!form.nom.trim()) {
      setFormError('Le nom de la marque est requis.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const formData = new FormData();
      formData.append('nom', form.nom.trim());
      formData.append('description', form.description.trim());

      // Logo uniquement si un nouveau fichier est sélectionné
      if (form.logoFile) {
        formData.append('logo', form.logoFile);
      }

      const token = tokenStorage.getAccess();
      if (!token) throw new Error('Session expirée');

      const endpoint = editTarget
        ? `/catalogue/marques/${editTarget.id}/`
        : '/catalogue/marques/';

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: editTarget ? 'PATCH' : 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail ?? "Erreur lors de l'enregistrement");
      }

      await fetchMarques();
      closeDrawer();
    } catch (e: any) {
      setFormError(e?.message ?? 'Une erreur est survenue.');
    } finally {
      setSaving(false);
    }
  };

  // ── Suppression avec confirmation ──────────────────────────────────────────
  const openDeleteModal = (marque: Marque) => {
    setDeleteTarget(marque);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setDeletingId(deleteTarget.id);
    try {
      await apiClient.delete(`/catalogue/marques/${deleteTarget.id}/`);
      setMarques((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      setShowDeleteModal(false);
      setDeleteTarget(null);
    } catch (e: any) {
      alert(e?.message ?? 'Impossible de supprimer cette marque (peut-être utilisée par des articles).');
    } finally {
      setDeletingId(null);
    }
  };

  const toggleSort = () => {
    setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
  };

  // ── Stats ──────────────────────────────────────────────────────────────────
  const stats = useMemo(
    () => ({
      total: marques.length,
    }),
    [marques]
  );

  // ── Render ligne simple (pas d’arborescence) ───────────────────────────────
  const renderRow = (marque: Marque) => (
    <div
      key={marque.id}
      className="flex items-center gap-4 px-5 py-4 border-b border-[#1a3a6a]/20 last:border-0 hover:bg-blue-500/[0.04] transition-colors group"
    >
      {/* Logo */}
      <div className="w-12 flex-shrink-0">
        {marque.logo ? (
          <img
            src={marque.logo}
            alt={marque.nom}
            className="w-10 h-10 object-cover rounded-2xl border border-blue-500/20 shadow-sm"
          />
        ) : (
          <div className="w-10 h-10 bg-blue-500/10 rounded-2xl flex items-center justify-center border border-blue-500/10">
            <Tag className="w-5 h-5 text-blue-400/40" />
          </div>
        )}
      </div>

      {/* Nom */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-white text-base truncate">{marque.nom}</p>
      </div>

      {/* Description */}
      <div className="flex-1 min-w-0 hidden md:block">
        <p className="text-sm text-blue-300/70 line-clamp-2">
          {marque.description || <span className="text-blue-400/30 italic">Aucune description</span>}
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => openEdit(marque)}
          title="Modifier"
          className="w-8 h-8 rounded-xl flex items-center justify-center text-blue-400/50 hover:text-blue-300 hover:bg-blue-500/15 border border-transparent hover:border-blue-500/20 transition-all"
        >
          <Edit2 className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => openDeleteModal(marque)}
          title="Supprimer"
          className="w-8 h-8 rounded-xl flex items-center justify-center text-red-400/40 hover:text-red-300 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  // ── JSX principal ──────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen p-6 space-y-6">
      {/* En-tête */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="text-xs font-medium text-blue-400/50 uppercase tracking-widest mb-1">
            Catalogue / Marques
          </p>
          <h1 className="text-3xl font-bold text-white">Gestion des Marques</h1>
          <p className="text-sm text-blue-300/40 mt-1">
            Référentiel des marques distribuées
          </p>
        </div>

        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-all duration-150 shadow-lg shadow-blue-900/30"
        >
          <Plus className="w-4 h-4" />
          Nouvelle marque
        </button>
      </div>

      {/* Stats */}
      <div className="rounded-2xl border border-[#1a3a6a]/30 bg-[#0a1628]/60 px-5 py-4 flex items-center gap-4">
        <div
          className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0"
        >
          <Tag className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <p className="text-3xl font-bold text-white leading-none">{loading ? '—' : stats.total}</p>
          <p className="text-sm text-blue-400/50">Marques au total</p>
        </div>
      </div>

      {/* Barre de recherche */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/40" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher une marque ou une description…"
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#0a1628]/80 border border-[#1a3a6a]/40 text-white text-sm placeholder:text-blue-400/30 focus:outline-none focus:border-blue-500/50 transition-colors"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-400/40 hover:text-blue-300 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-3xl border border-[#1a3a6a]/30 bg-[#0a1628]/60 overflow-hidden">
        {/* Header tableau */}
        <div className="flex items-center gap-4 px-5 py-3 border-b border-[#1a3a6a]/30 bg-[#071020]/60 text-xs font-semibold text-blue-400/50 uppercase tracking-widest">
          <div className="w-12" />
          <button
            onClick={toggleSort}
            className="flex-1 flex items-center gap-1.5 text-left hover:text-blue-300 transition-colors"
          >
            Nom
            <ArrowUpDown className="w-3 h-3" />
          </button>
          <div className="flex-1 hidden md:block">Description</div>
          <div className="w-20" />
        </div>

        {/* Corps */}
        {loading ? (
          <div className="py-20 flex flex-col items-center gap-3 text-blue-400/30">
            <div className="w-7 h-7 rounded-full border-2 border-blue-500/30 border-t-blue-400 animate-spin" />
            <span className="text-sm">Chargement des marques…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 flex flex-col items-center gap-3">
            <Tag className="w-12 h-12 text-blue-400/20" />
            <p className="text-sm text-blue-400/40">
              {search ? 'Aucune marque trouvée.' : 'Aucune marque enregistrée.'}
            </p>
            {!search && (
              <button
                onClick={openCreate}
                className="text-xs text-blue-400 hover:text-blue-300 underline underline-offset-2 transition-colors mt-2"
              >
                Créer la première marque
              </button>
            )}
          </div>
        ) : (
          <div>{filtered.map(renderRow)}</div>
        )}
      </div>

      {/* ── Drawer Création / Édition ──────────────────────────────────────── */}
      {drawerOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          onClick={closeDrawer}
        />
      )}

      <div
        className={`fixed top-0 right-0 h-full w-full max-w-md z-50 bg-[#070f1f] border-l border-[#1a3a6a]/40 transform transition-transform duration-300 flex flex-col ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header drawer */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#1a3a6a]/30">
          <div>
            <h2 className="text-lg font-bold text-white">
              {editTarget ? 'Modifier la marque' : 'Nouvelle marque'}
            </h2>
            <p className="text-xs text-blue-400/40 mt-0.5">
              {editTarget ? `ID #${editTarget.id}` : 'Ajouter une marque au catalogue'}
            </p>
          </div>
          <button
            onClick={closeDrawer}
            className="w-9 h-9 rounded-2xl flex items-center justify-center text-blue-400/50 hover:text-blue-300 hover:bg-blue-500/10 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Nom */}
          <div>
            <label className="block text-xs font-semibold text-blue-400/60 uppercase tracking-widest mb-2">
              Nom de la marque <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={form.nom}
              onChange={(e) => setForm((f) => ({ ...f, nom: e.target.value }))}
              placeholder="Ex : Nike, Adidas, Louis Vuitton…"
              className="w-full px-4 py-3 rounded-2xl bg-[#0a1628] border border-[#1a3a6a]/40 text-white placeholder:text-blue-400/30 focus:outline-none focus:border-blue-500/60"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-blue-400/60 uppercase tracking-widest mb-2">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Présentation de la marque…"
              rows={4}
              className="w-full px-4 py-3 rounded-2xl bg-[#0a1628] border border-[#1a3a6a]/40 text-white placeholder:text-blue-400/30 focus:outline-none focus:border-blue-500/60 resize-none"
            />
          </div>

          {/* Logo */}
          <div>
            <label className="block text-xs font-semibold text-blue-400/60 uppercase tracking-widest mb-2">
              Logo
            </label>

            {previewLogo && (
              <div className="mb-4 flex justify-center">
                <img
                  src={previewLogo}
                  alt="Logo"
                  className="w-28 h-28 object-cover rounded-3xl border border-[#1a3a6a]/30 shadow-inner"
                />
              </div>
            )}

            <input
              type="file"
              accept="image/*"
              onChange={handleLogoChange}
              className="block w-full text-sm text-blue-300 file:mr-4 file:py-3 file:px-6 file:rounded-2xl file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 bg-[#0a1628] border border-[#1a3a6a]/40 rounded-2xl py-3 px-4 cursor-pointer transition-colors"
            />

            <p className="text-[11px] text-blue-400/30 mt-2">
              PNG ou JPG recommandé • Sera affiché dans le catalogue et les fiches produits
            </p>
          </div>

          {/* Erreur */}
          {formError && (
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {formError}
            </div>
          )}
        </div>

        {/* Footer drawer */}
        <div className="px-6 py-5 border-t border-[#1a3a6a]/30 flex gap-3">
          <button
            onClick={closeDrawer}
            className="flex-1 py-3.5 rounded-2xl border border-[#1a3a6a]/40 text-blue-400/70 hover:text-blue-300 hover:border-blue-500/30 transition-all font-medium"
          >
            Annuler
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Enregistrement…
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                {editTarget ? 'Enregistrer les modifications' : 'Créer la marque'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Modal Confirmation Suppression ───────────────────────────────────── */}
      {showDeleteModal && deleteTarget && (
        <>
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
            onClick={() => {
              setShowDeleteModal(false);
              setDeleteTarget(null);
            }}
          />
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-[#070f1f] rounded-3xl border border-[#1a3a6a]/40 shadow-2xl overflow-hidden">
              <div className="px-6 pt-8 pb-6">
                <div className="flex items-center gap-3 text-red-400 mb-4">
                  <AlertCircle className="w-7 h-7" />
                  <h3 className="text-xl font-semibold text-white">Supprimer la marque</h3>
                </div>

                <p className="text-blue-100/80">
                  Êtes-vous sûr de vouloir supprimer la marque{' '}
                  <span className="font-semibold text-white">« {deleteTarget.nom} »</span> ?
                </p>
                <p className="text-xs text-red-300 mt-3">
                  Cette action est irréversible. Si des articles sont liés à cette marque, la suppression sera refusée par le système.
                </p>
              </div>

              <div className="flex gap-3 px-6 py-5 border-t border-[#1a3a6a]/30 bg-[#0a1628]">
                <button
                  onClick={() => {
                    setShowDeleteModal(false);
                    setDeleteTarget(null);
                  }}
                  className="flex-1 py-4 rounded-2xl border border-[#1a3a6a]/40 text-blue-400/70 hover:bg-[#1a3a6a]/10 font-medium transition-colors"
                >
                  Annuler
                </button>

                <button
                  onClick={handleConfirmDelete}
                  disabled={deletingId === deleteTarget.id}
                  className="flex-1 py-4 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-70 transition-colors"
                >
                  {deletingId === deleteTarget.id ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Trash2 className="w-5 h-5" />
                  )}
                  Supprimer définitivement
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}