'use client';

import { useEffect, useState } from 'react';
import { Save, Store,  AlertCircle, CheckCircle } from 'lucide-react';
import {  apiClients } from '../../../src/api/apiClient';

// ─── Types ────────────────────────────────────────────────────────────────
interface Magasin {
  id: string;
  nom: string;
  adresse: string;
  telephone: string;
  email: string;
  devise: string;
  taux_tva_defaut: number;
  logo: string | null;
  actif: boolean;
}


// ─── Composant principal ──────────────────────────────────────────────────
export default function ParametresPage() {
  const [magasin, setMagasin] = useState<Magasin | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);

  // ── Chargement des données ──────────────────────────────────────────────
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Récupérer le premier magasin (ou selon utilisateur connecté)
        const magasinsRes = await apiClients.get<{ results: Magasin[] }>('/administration/magasins/');
        const magasins = magasinsRes.results || magasinsRes;
        if (magasins.length > 0) setMagasin(magasins[0]);

        // Récupérer les paramètres globaux
       
      } catch (err) {
        setMessage({ type: 'error', text: 'Erreur de chargement des paramètres' });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // ── Mise à jour des champs du magasin ───────────────────────────────────
  const handleMagasinChange = (field: keyof Magasin, value: any) => {
    if (magasin) setMagasin({ ...magasin, [field]: value });
  };

  // ── Sauvegarde du magasin (avec logo optionnel) ─────────────────────────
  const saveMagasin = async () => {
    if (!magasin) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('nom', magasin.nom);
      formData.append('adresse', magasin.adresse);
      formData.append('telephone', magasin.telephone);
      formData.append('email', magasin.email);
      formData.append('devise', magasin.devise);
      formData.append('taux_tva_defaut', String(magasin.taux_tva_defaut));
      if (logoFile) formData.append('logo', logoFile);
      await apiClients.patchForm(`/administration/magasins/${magasin.id}/`, formData);
      setMessage({ type: 'success', text: 'Magasin mis à jour' });
      setLogoFile(null);
    } catch (err) {
      setMessage({ type: 'error', text: 'Erreur lors de la mise à jour du magasin' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-400 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Paramètres</h1>
        <p className="text-blue-400/70 text-sm">Configuration de la boutique et du système</p>
      </div>

      {message && (
        <div className={`flex items-center gap-2 p-3 rounded-xl text-sm ${
          message.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
        }`}>
          {message.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      {/* ── Informations du magasin ── */}
      {magasin && (
        <div className="bg-[#0a1930]/90 border border-[#1a3a60] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#1a3a60] pb-3">
            <Store className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-semibold text-white">Boutique / Magasin</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Nom du magasin</label>
              <input
                type="text"
                value={magasin.nom}
                onChange={(e) => handleMagasinChange('nom', e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Devise</label>
              <select
                value={magasin.devise}
                onChange={(e) => handleMagasinChange('devise', e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white"
              >
                <option value="XOF">XOF (FCFA)</option>
                <option value="EUR">EUR (Euro)</option>
                <option value="USD">USD (Dollar)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Téléphone</label>
              <input
                type="text"
                value={magasin.telephone}
                onChange={(e) => handleMagasinChange('telephone', e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Email</label>
              <input
                type="email"
                value={magasin.email}
                onChange={(e) => handleMagasinChange('email', e.target.value)}
                className="w-full px-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Adresse</label>
              <textarea
                value={magasin.adresse}
                onChange={(e) => handleMagasinChange('adresse', e.target.value)}
                rows={2}
                className="w-full px-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Taux TVA par défaut (%)</label>
              <input
                type="number"
                step="0.01"
                value={magasin.taux_tva_defaut}
                onChange={(e) => handleMagasinChange('taux_tva_defaut', parseFloat(e.target.value))}
                className="w-full px-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Logo</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                className="w-full text-sm text-blue-400/70 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-blue-500/20 file:text-blue-300"
              />
              {magasin.logo && (
                <img src={magasin.logo} alt="Logo" className="mt-2 h-12 w-auto object-contain" />
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={saveMagasin}
              disabled={saving}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-white font-medium flex items-center gap-2"
            >
              <Save className="w-4 h-4" /> Enregistrer le magasin
            </button>
          </div>
        </div>
      )}
    </div>
  );
}