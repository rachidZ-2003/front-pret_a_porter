'use client';

import { useEffect, useState } from 'react';
import { User, Mail, Lock, Shield, CheckCircle, AlertTriangle } from 'lucide-react';
import { apiClient } from '../../../src/api/apiClient';

// ─── Types ────────────────────────────────────────────────────────────────
interface Utilisateur {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  actif: boolean;
  deux_facteurs_actif: boolean;
  deux_facteurs_methode: string;
}

// ─── Composant principal ──────────────────────────────────────────────────
export default function ProfilPage() {
  const [user, setUser] = useState<Utilisateur | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // État du formulaire
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    ancien_mot_de_passe: '',
    mot_de_passe: '',
    confirmation_mot_de_passe: '',
  });

  // État pour la désactivation 2FA
  const [desactivating2FA, setDesactivating2FA] = useState(false);
  const [motDePasseConfirmation, setMotDePasseConfirmation] = useState('');

  // ── Chargement du profil ────────────────────────────────────────────────
  useEffect(() => {
    const fetchUser = async () => {
      try {
        // Récupérer l'utilisateur connecté via l'endpoint /me
        const res = await apiClient.get<Utilisateur>('/administration/utilisateurs/me/');
        setUser(res);
        // Pré-remplir le formulaire
        setFormData({
          nom: res.nom,
          prenom: res.prenom,
          email: res.email,
          ancien_mot_de_passe: '',
          mot_de_passe: '',
          confirmation_mot_de_passe: '',
        });
      } catch (err) {
        console.error(err);
        setMessage({ type: 'error', text: 'Impossible de charger votre profil.' });
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  // ── Mise à jour des champs ─────────────────────────────────────────────
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // ── Sauvegarde des informations personnelles ────────────────────────────
 const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    // Validation email
    if (!formData.email.includes('@')) {
      setMessage({ type: 'error', text: 'Email invalide.' });
      setSaving(false);
      return;
    }

    // Validation mot de passe si renseigné
    if (formData.mot_de_passe && formData.mot_de_passe !== formData.confirmation_mot_de_passe) {
      setMessage({ type: 'error', text: 'Les nouveaux mots de passe ne correspondent pas.' });
      setSaving(false);
      return;
    }

    try {
      // 1. Mettre à jour les informations personnelles (sans mot de passe)
      const payload = {
        nom: formData.nom,
        prenom: formData.prenom,
        email: formData.email,
      };
      await apiClient.patch(`/administration/utilisateurs/${user?.id}/`, payload);

      // 2. Changer le mot de passe si l'utilisateur a rempli les champs
      if (formData.mot_de_passe) {
        if (!formData.ancien_mot_de_passe) {
          throw new Error('Veuillez saisir votre ancien mot de passe.');
        }
        await apiClient.post('/administration/auth/change-password/', {
          ancien_mot_de_passe: formData.ancien_mot_de_passe,
          nouveau_mot_de_passe: formData.mot_de_passe,
          confirmation: formData.confirmation_mot_de_passe,
        });
      }

      // 3. Recharger les données utilisateur depuis /me/
      const freshUser = await apiClient.get<Utilisateur>('/administration/utilisateurs/me/');
      setUser(freshUser);
      setFormData({
        nom: freshUser.nom,
        prenom: freshUser.prenom,
        email: freshUser.email,
        ancien_mot_de_passe: '',
        mot_de_passe: '',
        confirmation_mot_de_passe: '',
      });
      setMessage({ type: 'success', text: 'Profil mis à jour avec succès.' });
    } catch (err: any) {
      const errorMsg = err.response?.data?.ancien_mot_de_passe?.[0]
                    || err.response?.data?.detail
                    || err.response?.data?.email
                    || 'Erreur lors de la mise à jour.';
      setMessage({ type: 'error', text: errorMsg });
    } finally {
      setSaving(false);
    }
  };
  // ── Désactivation du 2FA ───────────────────────────────────────────────
  const handleDesactiver2FA = async () => {
    if (!motDePasseConfirmation) {
      setMessage({ type: 'error', text: 'Veuillez entrer votre mot de passe pour désactiver la 2FA.' });
      return;
    }
    setDesactivating2FA(true);
    setMessage(null);
    try {
      await apiClient.post('/auth/2fa/desactiver/', { mot_de_passe: motDePasseConfirmation });
      setUser((prev) => prev ? { ...prev, deux_facteurs_actif: false } : null);
      setMessage({ type: 'success', text: 'Double authentification désactivée.' });
      setMotDePasseConfirmation('');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.detail || 'Mot de passe incorrect.' });
    } finally {
      setDesactivating2FA(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-400 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* En-tête */}
      <div>
        <h1 className="text-2xl font-bold text-white">Mon profil</h1>
        <p className="text-blue-400/70 text-sm">Gérez vos informations personnelles et la sécurité de votre compte</p>
      </div>

      {/* Messages de retour */}
      {message && (
        <div className={`flex items-center gap-3 px-4 py-3 rounded-xl ${
          message.type === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border border-red-500/20 text-red-400'
        }`}>
          {message.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          <span className="text-sm">{message.text}</span>
        </div>
      )}

      {/* Formulaire d'informations */}
      <form onSubmit={handleSave} className="bg-[#0a1930]/90 border border-[#1a3a60] rounded-2xl p-6 space-y-6">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <User className="w-5 h-5 text-blue-400" /> Informations personnelles
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Nom</label>
            <input
              type="text"
              name="nom"
              value={formData.nom}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white focus:outline-none focus:border-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Prénom</label>
            <input
              type="text"
              name="prenom"
              value={formData.prenom}
              onChange={handleChange}
              className="w-full px-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white focus:outline-none focus:border-blue-500"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Email</label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/40" />
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white focus:outline-none focus:border-blue-500"
              required
            />
          </div>
        </div>

       <div className="border-t border-[#1a3a60] pt-4">
  <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
    <Lock className="w-4 h-4 text-blue-400" /> Changer le mot de passe
  </h3>
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
    <div>
      <label className="block text-xs text-blue-400/60 mb-1">Ancien mot de passe</label>
      <input
        type="password"
        name="ancien_mot_de_passe"
        value={formData.ancien_mot_de_passe}
        onChange={(e) => setFormData({ ...formData, ancien_mot_de_passe: e.target.value })}
        className="w-full px-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white"
      />
    </div>
    <div>
      <label className="block text-xs text-blue-400/60 mb-1">Nouveau mot de passe</label>
      <input
        type="password"
        name="mot_de_passe"
        value={formData.mot_de_passe}
        onChange={(e) => setFormData({ ...formData, mot_de_passe: e.target.value })}
        className="w-full px-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white"
      />
    </div>
    <div className="sm:col-span-2">
      <label className="block text-xs text-blue-400/60 mb-1">Confirmation</label>
      <input
        type="password"
        name="confirmation_mot_de_passe"
        value={formData.confirmation_mot_de_passe}
        onChange={(e) => setFormData({ ...formData, confirmation_mot_de_passe: e.target.value })}
        className="w-full px-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white"
      />
    </div>
  </div>
</div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 rounded-xl text-white font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle className="w-4 h-4" />}
            Enregistrer
          </button>
        </div>
      </form>

      {/* Section 2FA (affichage conditionnel) */}
      {user?.deux_facteurs_actif ? (
        <div className="bg-[#0a1930]/90 border border-[#1a3a60] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-emerald-400" />
              <div>
                <h2 className="text-lg font-semibold text-white">Double authentification (2FA)</h2>
                <p className="text-xs text-blue-400/60">Actuellement activée via {user.deux_facteurs_methode}</p>
              </div>
            </div>
            <span className="bg-emerald-500/20 text-emerald-400 text-xs font-semibold px-2 py-1 rounded-full">ACTIF</span>
          </div>

          <div className="border-t border-[#1a3a60] pt-4">
            <p className="text-sm text-blue-300/70 mb-4">
              La désactivation de la double authentification rendra votre compte moins sécurisé. 
              Vous pourrez la réactiver ultérieurement depuis ce même écran.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">
                  Mot de passe pour confirmer
                </label>
                <input
                  type="password"
                  value={motDePasseConfirmation}
                  onChange={(e) => setMotDePasseConfirmation(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/50 text-white"
                  placeholder="Votre mot de passe actuel"
                />
              </div>
              <button
                onClick={handleDesactiver2FA}
                disabled={desactivating2FA}
                className="px-5 py-2 bg-red-600/80 hover:bg-red-500 rounded-xl text-white text-sm font-medium flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {desactivating2FA ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                Désactiver 2FA
              </button>
            </div>
          </div>
        </div>
      ) : (
        // Optionnel : afficher un bouton pour activer le 2FA (si non activé)
        <div className="bg-[#0a1930]/90 border border-[#1a3a60] rounded-2xl p-6 text-center">
          <Shield className="w-8 h-8 text-blue-400/40 mx-auto mb-2" />
          <p className="text-sm text-blue-400/60">La double authentification n’est pas activée sur votre compte.</p>
          <button
            onClick={() => window.location.href = '/securite/2fa'}
            className="mt-3 text-sm text-blue-400 hover:text-blue-300 underline underline-offset-2 cursor-pointer"
          >
            Activer la 2FA
          </button>
        </div>
      )}
    </div>
  );
}