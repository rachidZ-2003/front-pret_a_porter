'use client';

import { useState, useEffect } from 'react';
import { UserPlus, Edit, Trash2, Search, X, Check, Shield, Store } from 'lucide-react';
import { apiClient } from '../../../src/api/apiClient';




// ─── Types ────────────────────────────────────────────────────────────────
interface Role {
  id: number;
  libelle: string;
}

interface Magasin {
  id: number;
  nom: string;
  devise: string;
}

interface Utilisateur {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: Role | null;
  magasin: Magasin | null;
  actif: boolean;
  deux_facteurs_actif: boolean;
  date_creation: string;
}

interface ApiListResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ─── Composant principal ──────────────────────────────────────────────────
export default function GestionUtilisateurs() {
  const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [magasins, setMagasins] = useState<Magasin[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Utilisateur | null>(null);
  const [formData, setFormData] = useState({
    nom: '',
    prenom: '',
    email: '',
    mot_de_passe: '',
    role_id: '',
    magasin_id: '',
    actif: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // ── Chargement initial ─────────────────────────────────────────────────
  useEffect(() => {
    fetchUtilisateurs();
    fetchRoles();
    fetchMagasins();
  }, []);

  const fetchUtilisateurs = async () => {
    try {
      const res = await apiClient.get<ApiListResponse<Utilisateur>>('/administration/utilisateurs/');
      setUtilisateurs(res.results || (res as unknown as Utilisateur[]));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const res = await apiClient.get<ApiListResponse<Role>>('/administration/roles/');
      setRoles(res.results || (res as unknown as Role[]));
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMagasins = async () => {
    try {
      const res = await apiClient.get<ApiListResponse<Magasin>>('/administration/magasins/');
      setMagasins(res.results || (res as unknown as Magasin[]));
    } catch (err) {
      console.error(err);
    }
  };

  // ── Filtrage ─────────────────────────────────────────────────────────
  const utilisateursFiltres = utilisateurs.filter(u =>
    u.nom.toLowerCase().includes(search.toLowerCase()) ||
    u.prenom.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  // ── Ouvrir modal pour création / édition ──────────────────────────────
  const openCreateModal = () => {
    setEditingUser(null);
    setFormData({
      nom: '',
      prenom: '',
      email: '',
      mot_de_passe: '',
      role_id: '',
      magasin_id: '',
      actif: true,
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (user: Utilisateur) => {
    setEditingUser(user);
    setFormData({
      nom: user.nom,
      prenom: user.prenom,
      email: user.email,
      mot_de_passe: '',
      role_id: user.role?.id.toString() || '',
      magasin_id: user.magasin?.id.toString() || '',
      actif: user.actif,
    });
    setError('');
    setModalOpen(true);
  };

  // ── Soumission du formulaire ──────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const payload: any = {
        nom: formData.nom,
        prenom: formData.prenom,
        email: formData.email,
        actif: formData.actif,
      };
      if (formData.role_id) payload.role_id = parseInt(formData.role_id);
      if (formData.magasin_id) payload.magasin_id = parseInt(formData.magasin_id);
      if (!editingUser && formData.mot_de_passe) payload.mot_de_passe = formData.mot_de_passe;

      if (editingUser) {
        await apiClient.patch(`/administration/utilisateurs/${editingUser.id}/`, payload);
      } else {
        await apiClient.post('/administration/utilisateurs/', payload);
      }
      setModalOpen(false);
      fetchUtilisateurs();
    } catch (err: any) {
      const msg = err.response?.data || 'Erreur lors de l’enregistrement';
      setError(typeof msg === 'object' ? JSON.stringify(msg) : msg);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Suppression ───────────────────────────────────────────────────────
  const deleteUser = async (id: number) => {
    if (!confirm('Supprimer définitivement cet utilisateur ?')) return;
    try {
      await apiClient.delete(`/administration/utilisateurs/${id}/`);
      fetchUtilisateurs();
    } catch (err) {
      alert('Impossible de supprimer cet utilisateur (peut-être lié à des données).');
    }
  };

  // ── Rendu ─────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen p-6 space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs font-medium text-blue-400/50 uppercase tracking-widest">Administration</p>
          <h1 className="text-3xl font-bold text-white">Gestion des utilisateurs</h1>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-white font-semibold transition"
        >
          <UserPlus className="w-4 h-4" /> Nouvel utilisateur
        </button>
      </div>

      {/* Barre de recherche */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/40" />
        <input
          type="text"
          placeholder="Rechercher par nom, prénom ou email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0a1628]/80 border border-[#1a3a6a]/40 text-white placeholder:text-blue-400/30 focus:outline-none focus:border-blue-500/60"
        />
      </div>

      {/* Tableau des utilisateurs */}
      {loading ? (
        <div className="py-20 text-center text-blue-400/30">Chargement...</div>
      ) : utilisateursFiltres.length === 0 ? (
        <div className="py-20 text-center text-blue-400/30">Aucun utilisateur trouvé</div>
      ) : (
        <div className="rounded-2xl border border-[#1a3a6a]/30 bg-[#0a1628]/60 overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-[#1a3a6a]/30">
              <tr className="text-left text-xs font-semibold text-blue-400/50 uppercase tracking-widest">
                <th className="px-5 py-3">Nom complet</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Rôle</th>
                <th className="px-5 py-3">Magasin</th>
                <th className="px-5 py-3 text-center">2FA</th>
                <th className="px-5 py-3 text-center">Actif</th>
                <th className="px-5 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a3a6a]/15">
              {utilisateursFiltres.map((user) => (
                <tr key={user.id} className="hover:bg-blue-500/[0.04] transition">
                  <td className="px-5 py-3">
                    <div>
                      <p className="font-medium text-white">{user.prenom} {user.nom}</p>
                      <p className="text-[10px] text-blue-400/40">
                        Créé le {new Date(user.date_creation).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-sm text-blue-300/70">{user.email}</td>
                  <td className="px-5 py-3">
                    <span className="text-sm text-blue-400/60 bg-blue-500/10 px-2 py-1 rounded-lg">
                      {user.role?.libelle || '—'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm text-blue-400/60">{user.magasin?.nom || '—'}</td>
                  <td className="px-5 py-3 text-center">
                    {user.deux_facteurs_actif ? (
                      <span className="text-emerald-400 text-xs bg-emerald-500/10 px-2 py-1 rounded-full">✅</span>
                    ) : (
                      <span className="text-gray-500 text-xs">❌</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-center">
                    {user.actif ? (
                      <span className="text-emerald-400 text-xs bg-emerald-500/10 px-2 py-1 rounded-full">Actif</span>
                    ) : (
                      <span className="text-red-400 text-xs bg-red-500/10 px-2 py-1 rounded-full">Inactif</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => openEditModal(user)}
                        className="p-2 text-blue-400 hover:bg-blue-500/10 rounded-lg transition"
                        title="Modifier"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteUser(user.id)}
                        className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de création/édition */}
      {modalOpen && (
        <>
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" onClick={() => setModalOpen(false)} />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md">
            <div className="bg-[#0a1628] border border-[#1a3a6a]/50 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  {editingUser ? <Edit className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                  {editingUser ? 'Modifier l’utilisateur' : 'Nouvel utilisateur'}
                </h2>
                <button onClick={() => setModalOpen(false)} className="text-blue-400/40 hover:text-blue-300">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-300 text-xs p-3 rounded-xl whitespace-pre-wrap">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Nom *</label>
                  <input
                    type="text"
                    required
                    value={formData.nom}
                    onChange={(e) => setFormData({ ...formData, nom: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white focus:outline-none focus:border-blue-500/60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Prénom *</label>
                  <input
                    type="text"
                    required
                    value={formData.prenom}
                    onChange={(e) => setFormData({ ...formData, prenom: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white"
                  />
                </div>
                {!editingUser && (
                  <div>
                    <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Mot de passe *</label>
                    <input
                      type="password"
                      required
                      value={formData.mot_de_passe}
                      onChange={(e) => setFormData({ ...formData, mot_de_passe: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Rôle</label>
                  <select
                    value={formData.role_id}
                    onChange={(e) => setFormData({ ...formData, role_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white"
                  >
                    <option value="">Aucun</option>
                    {roles.map(role => (
                      <option key={role.id} value={role.id}>{role.libelle}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Magasin</label>
                  <select
                    value={formData.magasin_id}
                    onChange={(e) => setFormData({ ...formData, magasin_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white"
                  >
                    <option value="">Aucun</option>
                    {magasins.map(m => (
                      <option key={m.id} value={m.id}>{m.nom}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-blue-400/60 uppercase">Compte actif</span>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, actif: !formData.actif })}
                    className={`relative w-10 h-5 rounded-full transition-colors ${formData.actif ? 'bg-emerald-500' : 'bg-gray-600'}`}
                  >
                    <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${formData.actif ? 'left-5' : 'left-0.5'}`} />
                  </button>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="flex-1 py-2 rounded-xl border border-[#1a3a6a]/40 text-blue-400/70 hover:bg-white/5 transition"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {submitting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
                    {editingUser ? 'Mettre à jour' : 'Créer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  );
}