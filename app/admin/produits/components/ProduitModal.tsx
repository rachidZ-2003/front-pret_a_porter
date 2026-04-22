'use client';

import { useState, useEffect } from 'react';
import { X, Plus, Trash2, ChevronDown, Tag, Layers } from 'lucide-react';
import { apiClient, apiClients } from "../../../../src/api/apiClient";

/* ─────────────────────────────────────────────
   TYPES
───────────────────────────────────────────── */
interface Declinaison {
  id?: string;
  taille: string;
  coloris: string;
  stock_actuel: number;      // Pour création: stock initial | Pour édition: quantité à ajouter
  stock_minimum: number;
  stock_maximum: number | null;
  prix_vente_specifique: number | null;
  actif: boolean;
}

interface FormState {
  reference: string;
  designation: string;
  description: string;
  marque_id: string;
  categorie_id: string;
  fournisseur_id: string;
  magasin_id: string;
  prix_achat_ht: number;
  prix_vente_ttc: number;
  taux_tva: number;
  genre: string;
  actif: boolean;
  photo?: File | null;
}

interface SelectOption {
  id: string | number;
  nom?: string;
  name?: string;
  designation?: string;
  libelle?: string;
}

/* ─────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────── */
function getLabel(opt: SelectOption): string {
  return opt.nom ?? opt.name ?? opt.designation ?? opt.libelle ?? String(opt.id);
}

function extractList<T>(res: any): T[] {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.results)) return res.results;
  return [];
}

/* ─────────────────────────────────────────────
   VALEURS PAR DÉFAUT
───────────────────────────────────────────── */
const defaultForm: FormState = {
  reference: '',
  designation: '',
  description: '',
  marque_id: '',
  categorie_id: '',
  fournisseur_id: '',
  magasin_id: '',
  prix_achat_ht: 0,
  prix_vente_ttc: 0,
  taux_tva: 18,
  genre: '',
  actif: true,
  photo: null,
};

const defaultDeclinaison: Declinaison = {
  taille: '',
  coloris: '',
  stock_actuel: 0,
  stock_minimum: 5,
  stock_maximum: null,
  prix_vente_specifique: null,
  actif: true,
};

/* ─────────────────────────────────────────────
   STYLES
───────────────────────────────────────────── */
const inputClass = `
  w-full bg-[#071525]/80 border border-[#1a3a6a]/60
  hover:border-blue-500/40 focus:border-blue-500/60
  focus:ring-1 focus:ring-blue-500/20
  rounded-xl px-4 py-3 text-white text-sm
  placeholder:text-blue-400/25 outline-none
  transition-all duration-200
`;

const selectClass = `${inputClass} appearance-none cursor-pointer`;

/* ─────────────────────────────────────────────
   COMPOSANTS RÉUTILISABLES
───────────────────────────────────────────── */
function Field({
  label,
  children,
  required,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold tracking-wider uppercase text-blue-400/60">
        {label}
        {required && <span className="text-blue-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

function AsyncSelect({
  value,
  onChange,
  options,
  loading,
  placeholder = '— Sélectionner —',
  required,
}: {
  value: string;
  onChange: (val: string) => void;
  options: SelectOption[];
  loading: boolean;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={selectClass}
        required={required}
        disabled={loading}
      >
        <option value="">{loading ? 'Chargement...' : placeholder}</option>
        {options.map((opt) => (
          <option key={String(opt.id)} value={String(opt.id)}>
            {getLabel(opt)}
          </option>
        ))}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/40 pointer-events-none" />
    </div>
  );
}

/* ─────────────────────────────────────────────
   MODAL PRINCIPAL
───────────────────────────────────────────── */
export default function ProduitModal({
  isOpen,
  onClose,
  produitToEdit,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  produitToEdit: any;
  onSuccess?: () => void;
}) {
  const [form, setForm] = useState<FormState>(defaultForm);
  const [declinaisons, setDeclinaisons] = useState<Declinaison[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'infos' | 'declinaisons'>('infos');
  const [tauxTvaParDefaut, setTauxTvaParDefaut] = useState<number>(18);
  /* listes déroulantes */
  const [marques, setMarques] = useState<SelectOption[]>([]);
  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [fournisseurs, setFournisseurs] = useState<SelectOption[]>([]);
  const [magasins, setMagasins] = useState<SelectOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  
  

useEffect(() => {
  if (!isOpen) return;
  const fetchMagasin = async () => {
    try {
      const res = await apiClient.get('/administration/magasins/');
      const magasins = extractList<any>(res);
      if (magasins.length > 0) {
        const taux = parseFloat(magasins[0].taux_tva_defaut);
        setTauxTvaParDefaut(isNaN(taux) ? 18 : taux);
      }
    } catch (err) {
      console.error('Erreur chargement magasin', err);
    }
  };
  fetchMagasin();
}, [isOpen]);



  /* ── Chargement des listes ── */
  useEffect(() => {
    if (!isOpen) return;
    const fetchOptions = async () => {
      setLoadingOptions(true);
      try {
        const [mRes, cRes, fRes, magRes] = await Promise.allSettled([
          apiClient.get('/catalogue/marques/'),
          apiClient.get('/catalogue/categories/'),
          apiClient.get('/founisseurs/fournisseurs/'),
          apiClient.get('/administration/magasins/'),
        ]);
        if (mRes.status === 'fulfilled')   setMarques(extractList(mRes.value));
        if (cRes.status === 'fulfilled')   setCategories(extractList(cRes.value));
        if (fRes.status === 'fulfilled')   setFournisseurs(extractList(fRes.value));
        if (magRes.status === 'fulfilled') setMagasins(extractList(magRes.value));
      } catch (err) {
        console.error('Erreur chargement options:', err);
      } finally {
        setLoadingOptions(false);
      }
    };
    fetchOptions();
  }, [isOpen]);

  /* ── Pré-remplissage en mode édition ── */
  useEffect(() => {
    if (!isOpen) return;
    if (produitToEdit) {
      const { declinaisons: decs, ...rest } = produitToEdit;
      setForm({
        reference:      rest.reference ?? '',
        designation:    rest.designation ?? '',
        description:    rest.description ?? '',
        marque_id:      String(rest.marque?.id ?? rest.marque_id ?? ''),
        categorie_id:   String(rest.categorie?.id ?? rest.categorie_id ?? ''),
        fournisseur_id: String(rest.fournisseur?.id ?? rest.fournisseur_id ?? ''),
        magasin_id:     String(rest.magasin?.id ?? rest.magasin_id ?? ''),
        prix_achat_ht:  rest.prix_achat_ht ?? 0,
        prix_vente_ttc: rest.prix_vente_ttc ?? 0,
        taux_tva:       rest.taux_tva ?? 18,
        genre:          rest.genre ?? '',
        actif:          rest.actif ?? true,
        photo:          null,
      });
      
      // En édition: on charge les déclinaisons existantes avec stock_actuel = 0
      // car ce champ représentera la "quantité à ajouter"
      setDeclinaisons(
        (decs ?? []).map((d: Declinaison) => ({ 
          ...d, 
          stock_actuel: 0  // ← champ "quantité à ajouter" pour l'édition
        }))
      );
    } else {
      setForm(
        {
  ...defaultForm,
  taux_tva: tauxTvaParDefaut,
}
      );
      setDeclinaisons([]);
    }
    setError(null);
    setActiveTab('infos');
  }, [produitToEdit, isOpen,tauxTvaParDefaut]);

  /* ── Gestion des déclinaisons ── */
  const addDeclinaison = () => {
    setDeclinaisons((prev) => [...prev, { ...defaultDeclinaison }]);
  };

  const removeDeclinaison = (i: number) => {
    setDeclinaisons((prev) => prev.filter((_, idx) => idx !== i));
  };

  const updateDeclinaison = (i: number, field: keyof Declinaison, value: any) => {
    setDeclinaisons((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: value };
      return next;
    });
  };

  /* ── Construction du payload pour l'API ── */
  const buildDeclinaisonsPayload = () => {
    if (declinaisons.length === 0) return null;

    if (!produitToEdit) {
      // MODE CRÉATION: envoyer les déclinaisons avec stock_initial
      return declinaisons.map((d) => ({
        taille: d.taille,
        coloris: d.coloris,
        stock_initial: d.stock_actuel,        // ← stock initial pour la création
        stock_minimum: d.stock_minimum,
        stock_maximum: d.stock_maximum,
        prix_vente_specifique: d.prix_vente_specifique,
        actif: d.actif,
      }));
    } else {
      // MODE ÉDITION: envoyer les déclinaisons avec quantite_ajout
      return declinaisons
        .filter(d => d.id) // Seulement les déclinaisons existantes
        .map((d) => ({
          id: d.id,
          taille: d.taille,
          coloris: d.coloris,
          quantite_ajout: d.stock_actuel,     // ← quantité à ajouter au stock existant
          stock_minimum: d.stock_minimum,
          stock_maximum: d.stock_maximum,
          prix_vente_specifique: d.prix_vente_specifique,
          actif: d.actif,
        }));
    }
  };

  /* ── Soumission ── */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const fd = new FormData();

      // Champs obligatoires
      fd.append('reference', form.reference.trim());
      fd.append('designation', form.designation.trim());
      fd.append('prix_vente_ttc', String(form.prix_vente_ttc));
      fd.append('magasin', String(form.magasin_id));

      // Champs optionnels
      if (form.description?.trim()) fd.append('description', form.description.trim());
      if (form.prix_achat_ht > 0) fd.append('prix_achat_ht', String(form.prix_achat_ht));
      if (form.taux_tva !== 18) fd.append('taux_tva', String(form.taux_tva));
      if (form.genre) fd.append('genre', form.genre);
      fd.append('actif', form.actif ? 'true' : 'false');

      // Relations
      if (form.marque_id) fd.append('marque_id', form.marque_id);
      if (form.categorie_id) fd.append('categorie_id', form.categorie_id);
      if (form.fournisseur_id) fd.append('fournisseur', form.fournisseur_id);

      // Photo
      if (form.photo instanceof File) {
        fd.append('photo', form.photo);
      }

      // Déclinaisons
      const declinaisonsPayload = buildDeclinaisonsPayload();
      if (declinaisonsPayload) {
        fd.append('declinaisons', JSON.stringify(declinaisonsPayload));
      }

      // Appel API
      if (produitToEdit) {
        await apiClients.putForm(`/catalogue/articles/${produitToEdit.id}/`, fd);
      } else {
        await apiClients.postForm('/catalogue/articles/', fd);
      }

      onSuccess?.();
      onClose();
      window.location.reload();
    } catch (err: any) {
      console.error('Erreur soumission:', err);
      
      // Amélioration de l'affichage des erreurs
      if (err.response?.data) {
        const errorData = err.response.data;
        if (typeof errorData === 'object') {
          const messages = Object.entries(errorData)
            .map(([key, value]) => `${key}: ${value}`)
            .join('\n');
          setError(messages);
        } else {
          setError(String(errorData));
        }
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('Une erreur est survenue lors de la soumission.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const isEdit = Boolean(produitToEdit);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="
        relative z-10
        bg-[#071525] border border-[#1a3a6a]/60
        rounded-t-3xl sm:rounded-3xl
        w-full sm:max-w-4xl
        max-h-[96vh] sm:max-h-[90vh]
        flex flex-col
        shadow-[0_0_80px_rgba(0,0,0,0.8)]
      ">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1a3a6a]/40 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-500/25 flex items-center justify-center">
              <Layers className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white leading-tight">
                {isEdit ? 'Modifier le produit' : 'Nouveau produit'}
              </h2>
              {isEdit && (
                <p className="text-xs text-blue-400/40 font-mono">{produitToEdit?.reference}</p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-blue-400/40 hover:text-white hover:bg-white/5 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Tabs ── */}
        <div className="flex border-b border-[#1a3a6a]/40 flex-shrink-0 px-6">
          {[
            { id: 'infos', label: 'Informations', icon: Tag },
            { id: 'declinaisons', label: `Déclinaisons (${declinaisons.length})`, icon: Layers },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id as any)}
              className={`
                flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-all
                ${activeTab === id
                  ? 'border-blue-500 text-blue-300'
                  : 'border-transparent text-blue-400/40 hover:text-blue-400/70'
                }
              `}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* ── Erreur globale ── */}
        {error && (
          <div className="mx-6 mt-4 flex-shrink-0 bg-red-500/10 border border-red-500/25 text-red-300 text-xs rounded-xl px-4 py-3 whitespace-pre-wrap font-mono max-h-40 overflow-y-auto">
            {error}
          </div>
        )}

        {/* ── Contenu scrollable ── */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-6 py-5">

            {/* ─── TAB : Informations ─── */}
            {activeTab === 'infos' && (
              <div className="space-y-5">

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Référence" required>
                    <input
                      value={form.reference}
                      onChange={(e) => setForm({ ...form, reference: e.target.value })}
                      placeholder="REF-001"
                      className={inputClass}
                      required
                    />
                  </Field>
                  <Field label="Désignation" required>
                    <input
                      value={form.designation}
                      onChange={(e) => setForm({ ...form, designation: e.target.value })}
                      placeholder="Nom du produit"
                      className={inputClass}
                      required
                    />
                  </Field>
                </div>

                <Field label="Description">
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Description détaillée du produit..."
                    rows={3}
                    className={`${inputClass} resize-none`}
                  />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field label="Marque">
                    <AsyncSelect
                      value={form.marque_id}
                      onChange={(val) => setForm({ ...form, marque_id: val })}
                      options={marques}
                      loading={loadingOptions}
                      placeholder="— Choisir une marque —"
                    />
                  </Field>
                  <Field label="Catégorie">
                    <AsyncSelect
                      value={form.categorie_id}
                      onChange={(val) => setForm({ ...form, categorie_id: val })}
                      options={categories}
                      loading={loadingOptions}
                      placeholder="— Choisir une catégorie —"
                    />
                  </Field>
                  <Field label="Genre">
                    <div className="relative">
                      <select
                        value={form.genre}
                        onChange={(e) => setForm({ ...form, genre: e.target.value })}
                        className={selectClass}
                      >
                        <option value="">— Sélectionner —</option>
                        <option value="homme">Homme</option>
                        <option value="femme">Femme</option>
                        <option value="enfant">Enfant</option>
                        <option value="mixte">Mixte</option>
                      </select>
                      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/40 pointer-events-none" />
                    </div>
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Fournisseur">
                    <AsyncSelect
                      value={form.fournisseur_id}
                      onChange={(val) => setForm({ ...form, fournisseur_id: val })}
                      options={fournisseurs}
                      loading={loadingOptions}
                      placeholder="— Choisir un fournisseur —"
                    />
                  </Field>
                  <Field label="Magasin" required>
                    <AsyncSelect
                      value={form.magasin_id}
                      onChange={(val) => setForm({ ...form, magasin_id: val })}
                      options={magasins}
                      loading={loadingOptions}
                      placeholder="— Choisir un magasin —"
                      required
                    />
                  </Field>
                </div>

                {/* Photo */}
                <Field label="Photo produit">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setForm({ ...form, photo: e.target.files?.[0] || null })
                    }
                    className={`${inputClass} file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-blue-500/20 file:text-blue-300 hover:file:bg-blue-500/30 cursor-pointer`}
                  />
                </Field>

                {/* Tarification */}
                <div className="rounded-2xl border border-[#1a3a6a]/40 bg-[#050e1d]/60 p-4 space-y-4">
                  <p className="text-xs font-semibold tracking-wider uppercase text-blue-400/50">
                    Tarification
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Field label="Prix achat HT">
                      <div className="relative">
                        <input
                          type="number" step="0.01" min="0"
                          value={form.prix_achat_ht}
                          onChange={(e) => setForm({ ...form, prix_achat_ht: parseFloat(e.target.value) || 0 })}
                          className={`${inputClass} pr-16`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-blue-400/40 font-mono">XOF</span>
                      </div>
                    </Field>
                    <Field label="Prix vente TTC" required>
                      <div className="relative">
                        <input
                          type="number" step="0.01" min="0"
                          value={form.prix_vente_ttc}
                          onChange={(e) => setForm({ ...form, prix_vente_ttc: parseFloat(e.target.value) || 0 })}
                          className={`${inputClass} pr-16`}
                          required
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-blue-400/40 font-mono">XOF</span>
                      </div>
                    </Field>
                    <Field label="Taux TVA (%)">
                      <div className="relative">
                        <input
                          type="number" step="0.5" min="0" max="100"
                          value={form.taux_tva}
                          onChange={(e) => setForm({ ...form, taux_tva: parseFloat(e.target.value) || 0 })}
                          className={`${inputClass} pr-10`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-blue-400/40">%</span>
                      </div>
                    </Field>
                  </div>

                  {form.prix_achat_ht > 0 && form.prix_vente_ttc > 0 && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-blue-400/40">Marge brute indicative :</span>
                      <span className={`font-bold font-mono ${form.prix_vente_ttc > form.prix_achat_ht ? 'text-emerald-400' : 'text-red-400'}`}>
                        {(form.prix_vente_ttc - form.prix_achat_ht).toLocaleString('fr-FR')} XOF
                        {' '}({Math.round(((form.prix_vente_ttc - form.prix_achat_ht) / form.prix_vente_ttc) * 100)}%)
                      </span>
                    </div>
                  )}
                </div>

                {/* Statut actif */}
                <div className="flex items-center justify-between bg-[#050e1d]/60 border border-[#1a3a6a]/40 rounded-2xl px-5 py-4">
                  <div>
                    <p className="text-sm font-medium text-white">Produit actif</p>
                    <p className="text-xs text-blue-400/40 mt-0.5">Visible dans le catalogue et le POS</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, actif: !form.actif })}
                    className={`relative w-12 h-6 rounded-full transition-colors duration-200 ${form.actif ? 'bg-blue-600' : 'bg-[#1a3a6a]/60 border border-[#1a3a6a]'}`}
                  >
                    <span className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all duration-200 ${form.actif ? 'left-7' : 'left-1'}`} />
                  </button>
                </div>

              </div>
            )}

            {/* ─── TAB : Déclinaisons ─── */}
            {activeTab === 'declinaisons' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-blue-400/40">
                    {isEdit 
                      ? "Gérez les variantes du produit (taille/coloris). La quantité sera ajoutée au stock existant."
                      : "Ajoutez les variantes du produit avec leur stock initial."
                    }
                  </p>
                  <button
                    type="button"
                    onClick={addDeclinaison}
                    className="flex items-center gap-2 text-xs font-semibold text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/20 hover:border-blue-500/35 px-3 py-2 rounded-xl transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Ajouter une variante
                  </button>
                </div>

                {declinaisons.length === 0 && (
                  <div className="text-center py-12 text-blue-400/30 text-sm border border-dashed border-[#1a3a6a]/40 rounded-2xl">
                    Aucune déclinaison · cliquez sur « Ajouter une variante »
                  </div>
                )}

                {declinaisons.map((dec, i) => (
                  <div key={i} className="bg-[#050e1d]/60 border border-[#1a3a6a]/40 hover:border-blue-500/20 rounded-2xl p-4 transition-colors">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <span className="text-xs font-mono text-blue-400/40">
                          Variante #{i + 1}
                          {dec.id && <span className="ml-2 text-blue-400/20">· ID: {dec.id}</span>}
                        </span>
                        {dec.id && dec.stock_actuel > 0 && (
                          <p className="text-xs text-blue-400/60 mt-1">
                             {dec.stock_actuel} unité(s) seront AJOUTÉES au stock existant
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeDeclinaison(i)}
                        className="text-red-400/40 hover:text-red-300 hover:bg-red-500/10 w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <Field label="Taille">
                        <input
                          placeholder="S, M, L, XL, 42..."
                          value={dec.taille}
                          onChange={(e) => updateDeclinaison(i, 'taille', e.target.value)}
                          className={inputClass}
                        />
                      </Field>
                      <Field label="Coloris">
                        <input
                          placeholder="Noir, Blanc..."
                          value={dec.coloris}
                          onChange={(e) => updateDeclinaison(i, 'coloris', e.target.value)}
                          className={inputClass}
                        />
                      </Field>

                      {/* Champ quantité - adapté selon le mode */}
                      <Field 
                        label={dec.id 
                          ? "Quantité à ajouter" 
                          : "Stock initial"
                        }
                        required={!dec.id}
                      >
                        <input
                          type="number"
                          min="0"
                          value={dec.stock_actuel}
                          onChange={(e) =>
                            updateDeclinaison(i, 'stock_actuel', parseInt(e.target.value) || 0)
                          }
                          className={inputClass}
                        />
                        {dec.id && dec.stock_actuel === 0 && (
                          <p className="text-xs text-amber-400/60 mt-1">
                             Aucune quantité ajoutée
                          </p>
                        )}
                      </Field>

                      <Field label="Stock minimum d'alerte">
                        <input
                          type="number" min="0"
                          value={dec.stock_minimum}
                          onChange={(e) =>
                            updateDeclinaison(i, 'stock_minimum', parseInt(e.target.value) || 0)
                          }
                          className={inputClass}
                        />
                      </Field>
                      <Field label="Stock maximum">
                        <input
                          type="number" min="0"
                          value={dec.stock_maximum ?? ''}
                          placeholder="Illimité"
                          onChange={(e) =>
                            updateDeclinaison(i, 'stock_maximum', e.target.value ? parseInt(e.target.value) : null)
                          }
                          className={inputClass}
                        />
                      </Field>
                      <Field label="Prix spécifique">
                        <div className="relative">
                          <input
                            type="number" step="0.01" min="0"
                            value={dec.prix_vente_specifique ?? ''}
                            placeholder="Prix par défaut"
                            onChange={(e) =>
                              updateDeclinaison(i, 'prix_vente_specifique', e.target.value ? parseFloat(e.target.value) : null)
                            }
                            className={`${inputClass} pr-14`}
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-blue-400/40 font-mono">XOF</span>
                        </div>
                      </Field>
                    </div>
                  </div>
                ))}

                {/* Récapitulatif pour l'édition */}
                {isEdit && declinaisons.filter(d => d.id && d.stock_actuel > 0).length > 0 && (
                  <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-3">
                    <p className="text-xs text-blue-400/80">
                       Résumé des ajouts de stock :<br/>
                      {declinaisons
                        .filter(d => d.id && d.stock_actuel > 0)
                        .map(d => `- ${d.taille || '?'} / ${d.coloris || '?'} : +${d.stock_actuel} unité(s)`)
                        .map((text, idx) => <span key={idx} className="block ml-2">{text}</span>)
                      }
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Footer ── */}
          <div className="flex-shrink-0 flex items-center justify-end gap-3 px-6 py-4 border-t border-[#1a3a6a]/40 bg-[#050e1d]/40">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm text-blue-400/60 hover:text-white hover:bg-white/5 rounded-xl transition-all"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="
                relative overflow-hidden
                bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed
                text-white font-semibold text-sm
                px-6 py-2.5 rounded-xl
                shadow-[0_0_20px_rgba(59,130,246,0.25)]
                hover:shadow-[0_0_30px_rgba(59,130,246,0.4)]
                transition-all duration-200
                flex items-center gap-2
              "
            >
              {submitting && (
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
              {isEdit ? 'Enregistrer les modifications' : 'Créer le produit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}