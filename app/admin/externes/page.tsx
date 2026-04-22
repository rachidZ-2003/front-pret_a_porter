'use client';

import { useState, useEffect } from 'react';
import { UserPlus, Truck, Edit, Trash2, Search, X, Check, Phone, Mail, Building } from 'lucide-react';
import { apiClient } from '../../../src/api/apiClient';

// ─── Types ────────────────────────────────────────────────────────────────
interface Client {
  id: number;
  nom: string;
  prenom: string;
  telephone: string;
  email: string;
  adresse: string;
  points_fidelite: number;
  niveau_fidelite: string;
  actif: boolean;
  magasin?: { id: number; nom: string };
}

interface Fournisseur {
  id: number;
  raison_sociale: string;
  contact: string;
  telephone: string;
  email: string;
  adresse: string;
  pays: string;
  delai_livraison: number;
  actif: boolean;
  magasin?: { id: number; nom: string };
}

interface ApiListResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

interface Magasin {
  id: number;
  nom: string;
  devise: string;
}

export default function GestionClientsFournisseurs() {
  const [activeTab, setActiveTab] = useState<'clients' | 'fournisseurs'>('clients');

  // Clients
  const [clients, setClients] = useState<Client[]>([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [searchClient, setSearchClient] = useState('');
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [clientForm, setClientForm] = useState({
    nom: '',
    prenom: '',
    telephone: '',
    email: '',
    adresse: '',
    actif: true,
    magasin_id: 0,
  });

  // Fournisseurs
  const [fournisseurs, setFournisseurs] = useState<Fournisseur[]>([]);
  const [loadingFournisseurs, setLoadingFournisseurs] = useState(false);
  const [searchFournisseur, setSearchFournisseur] = useState('');
  const [fournisseurModalOpen, setFournisseurModalOpen] = useState(false);
  const [editingFournisseur, setEditingFournisseur] = useState<Fournisseur | null>(null);
  const [fournisseurForm, setFournisseurForm] = useState({
    raison_sociale: '',
    contact: '',
    telephone: '',
    email: '',
    adresse: '',
    pays: '',
    delai_livraison: 7,
    actif: true,
    magasin_id: 0,
  });

  const [magasins, setMagasins] = useState<Magasin[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // ── Chargement des magasins ──────────────────────────────────────────
  const fetchMagasins = async () => {
    try {
      const res = await apiClient.get<ApiListResponse<Magasin>>('/administration/magasins/');
      const magasinsList = res.results || (res as unknown as Magasin[]);
      setMagasins(magasinsList);
    } catch (err) {
      console.error(err);
    }
  };

  // ── Chargement initial ─────────────────────────────────────────────────
  useEffect(() => {
    fetchMagasins();
  }, []);

  useEffect(() => {
    if (activeTab === 'clients') fetchClients();
    else fetchFournisseurs();
  }, [activeTab]);

  // Sélection automatique du premier magasin (pour nouveau client/fournisseur)
  useEffect(() => {
    if (magasins.length > 0 && !editingClient && clientForm.magasin_id === 0) {
      setClientForm(prev => ({ ...prev, magasin_id: magasins[0].id }));
    }
  }, [magasins, editingClient]);

  useEffect(() => {
    if (magasins.length > 0 && !editingFournisseur && fournisseurForm.magasin_id === 0) {
      setFournisseurForm(prev => ({ ...prev, magasin_id: magasins[0].id }));
    }
  }, [magasins, editingFournisseur]);

  // ── Clients ───────────────────────────────────────────────────────────
  const fetchClients = async () => {
    setLoadingClients(true);
    try {
      const res = await apiClient.get<{ results: Client[] }>('/clients/clients/');
      setClients(res.results || (res as unknown as Client[]));
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingClients(false);
    }
  };

  const openClientModal = (client?: Client) => {
    if (client) {
      setEditingClient(client);
      setClientForm({
        nom: client.nom,
        prenom: client.prenom,
        telephone: client.telephone || '',
        email: client.email || '',
        adresse: client.adresse || '',
        actif: client.actif,
        magasin_id: client.magasin?.id || 0,
      });
    } else {
      setEditingClient(null);
      setClientForm({
        nom: '',
        prenom: '',
        telephone: '',
        email: '',
        adresse: '',
        actif: true,
        magasin_id: magasins.length > 0 ? magasins[0].id : 0,
      });
    }
    setError('');
    setClientModalOpen(true);
  };

  const handleClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const payload = {
      nom: clientForm.nom,
      prenom: clientForm.prenom,
      telephone: clientForm.telephone,
      email: clientForm.email,
      adresse: clientForm.adresse,
      actif: clientForm.actif,
      magasin: clientForm.magasin_id,
    };

    try {
      if (editingClient) {
        await apiClient.patch(`/clients/clients/${editingClient.id}/`, payload);
      } else {
        await apiClient.post('/clients/clients/', payload);
      }
      setClientModalOpen(false);
      fetchClients();
    } catch (err: any) {
      const msg = err.response?.data || 'Erreur lors de l’enregistrement';
      setError(typeof msg === 'object' ? JSON.stringify(msg) : msg);
    } finally {
      setSubmitting(false);
    }
  };

  const deleteClient = async (id: number) => {
    if (!confirm('Supprimer définitivement ce client ?')) return;
    try {
      await apiClient.delete(`/clients/clients/${id}/`);
      fetchClients();
    } catch (err) {
      alert('Impossible de supprimer ce client (peut-être lié à des ventes).');
    }
  };

  // ── Fournisseurs (URL gardée "founisseurs" comme confirmé) ──────────────
  const fetchFournisseurs = async () => {
    setLoadingFournisseurs(true);
    try {
      const res = await apiClient.get<{ results: Fournisseur[] }>('/founisseurs/fournisseurs/');
      setFournisseurs(res.results || (res as unknown as Fournisseur[]));
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingFournisseurs(false);
    }
  };

  const openFournisseurModal = (fournisseur?: Fournisseur) => {
    if (fournisseur) {
      setEditingFournisseur(fournisseur);
      setFournisseurForm({
        raison_sociale: fournisseur.raison_sociale,
        contact: fournisseur.contact || '',
        telephone: fournisseur.telephone || '',
        email: fournisseur.email || '',
        adresse: fournisseur.adresse || '',
        pays: fournisseur.pays || '',
        delai_livraison: fournisseur.delai_livraison,
        actif: fournisseur.actif,
        magasin_id: fournisseur.magasin?.id || 0,
      });
    } else {
      setEditingFournisseur(null);
      setFournisseurForm({
        raison_sociale: '',
        contact: '',
        telephone: '',
        email: '',
        adresse: '',
        pays: '',
        delai_livraison: 7,
        actif: true,
        magasin_id: magasins.length > 0 ? magasins[0].id : 0,
      });
    }
    setError('');
    setFournisseurModalOpen(true);
  };

  const handleFournisseurSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    const payload = {
      raison_sociale: fournisseurForm.raison_sociale,
      contact: fournisseurForm.contact,
      telephone: fournisseurForm.telephone,
      email: fournisseurForm.email,
      adresse: fournisseurForm.adresse,
      pays: fournisseurForm.pays,
      delai_livraison: fournisseurForm.delai_livraison,
      actif: fournisseurForm.actif,
      magasin: fournisseurForm.magasin_id,
    };

    try {
      if (editingFournisseur) {
        await apiClient.patch(`/founisseurs/fournisseurs/${editingFournisseur.id}/`, payload);
      } else {
        await apiClient.post('/founisseurs/fournisseurs/', payload);
      }
      setFournisseurModalOpen(false);
      fetchFournisseurs();
    } catch (err: any) {
      const msg = err.response?.data || 'Erreur lors de l’enregistrement';
      setError(typeof msg === 'object' ? JSON.stringify(msg) : msg);
    } finally {
      setSubmitting(false);
    }
  };

  const deleteFournisseur = async (id: number) => {
    if (!confirm('Supprimer définitivement ce fournisseur ?')) return;
    try {
      await apiClient.delete(`/founisseurs/fournisseurs/${id}/`);
      fetchFournisseurs();
    } catch (err) {
      alert('Impossible de supprimer ce fournisseur (peut-être lié à des commandes).');
    }
  };

  // ── Filtrage ─────────────────────────────────────────────────────────
  const clientsFiltres = clients.filter(c =>
    c.nom.toLowerCase().includes(searchClient.toLowerCase()) ||
    c.prenom.toLowerCase().includes(searchClient.toLowerCase()) ||
    (c.telephone && c.telephone.includes(searchClient))
  );

  const fournisseursFiltres = fournisseurs.filter(f =>
    f.raison_sociale.toLowerCase().includes(searchFournisseur.toLowerCase()) ||
    (f.contact && f.contact.toLowerCase().includes(searchFournisseur.toLowerCase()))
  );

  // ── Rendu ─────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen p-6 space-y-6">
      {/* En-tête avec onglets */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs font-medium text-blue-400/50 uppercase tracking-widest">Relations</p>
          <h1 className="text-3xl font-bold text-white">Les autres utilisateurs</h1>
        </div>
        <div className="flex bg-[#0a1628] rounded-xl p-1 border border-[#1a3a6a]/30">
          <button
            onClick={() => setActiveTab('clients')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all ${
              activeTab === 'clients' ? 'bg-blue-600 text-white' : 'text-blue-300/60 hover:text-blue-200'
            }`}
          >
            <UserPlus className="w-4 h-4" /> Clients
          </button>
          <button
            onClick={() => setActiveTab('fournisseurs')}
            className={`px-5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all ${
              activeTab === 'fournisseurs' ? 'bg-blue-600 text-white' : 'text-blue-300/60 hover:text-blue-200'
            }`}
          >
            <Truck className="w-4 h-4" /> Fournisseurs
          </button>
        </div>
      </div>

      {/* ===================== SECTION CLIENTS ===================== */}
      {activeTab === 'clients' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center gap-4 flex-wrap">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/40" />
              <input
                type="text"
                placeholder="Rechercher par nom, prénom ou téléphone..."
                value={searchClient}
                onChange={(e) => setSearchClient(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0a1628]/80 border border-[#1a3a6a]/40 text-white placeholder:text-blue-400/30 focus:outline-none focus:border-blue-500/60"
              />
            </div>
            <button
              onClick={() => openClientModal()}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-white font-semibold transition"
            >
              <UserPlus className="w-4 h-4" /> Nouveau client
            </button>
          </div>

          {loadingClients ? (
            <div className="py-20 text-center text-blue-400/30">Chargement...</div>
          ) : clientsFiltres.length === 0 ? (
            <div className="py-20 text-center text-blue-400/30">Aucun client trouvé</div>
          ) : (
            <div className="rounded-2xl border border-[#1a3a6a]/30 bg-[#0a1628]/60 overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-[#1a3a6a]/30">
                  <tr className="text-left text-xs font-semibold text-blue-400/50 uppercase tracking-widest">
                    <th className="px-5 py-3">Nom complet</th>
                    <th className="px-5 py-3">Téléphone</th>
                    <th className="px-5 py-3">Email</th>
                    <th className="px-5 py-3">Magasin</th>
                    <th className="px-5 py-3">Fidélité</th>
                    <th className="px-5 py-3 text-center">Actif</th>
                    <th className="px-5 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a3a6a]/15">
                  {clientsFiltres.map((client) => (
                    <tr key={client.id} className="hover:bg-blue-500/[0.04] transition">
                      <td className="px-5 py-3">
                        <div>
                          <p className="font-medium text-white">{client.prenom} {client.nom}</p>
                          {client.adresse && <p className="text-xs text-blue-400/40 truncate max-w-xs">{client.adresse}</p>}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-blue-300/70">{client.telephone || '—'}</td>
                      <td className="px-5 py-3 text-sm text-blue-300/70">{client.email || '—'}</td>
                      <td className="px-5 py-3 text-sm text-blue-300/70">{client.magasin?.nom || '—'}</td>
                      <td className="px-5 py-3">
                        <span className="text-xs bg-amber-500/10 text-amber-400 px-2 py-1 rounded-lg">
                          {client.points_fidelite} pts
                        </span>
                      </td>
                      <td className="px-5 py-3 text-center">
                        {client.actif ? (
                          <span className="text-emerald-400 text-xs bg-emerald-500/10 px-2 py-1 rounded-full">Actif</span>
                        ) : (
                          <span className="text-red-400 text-xs bg-red-500/10 px-2 py-1 rounded-full">Inactif</span>
                        )}
                       </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => openClientModal(client)} className="p-2 text-blue-400 hover:bg-blue-500/10 rounded-lg">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button onClick={() => deleteClient(client.id)} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg">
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
        </div>
      )}

      {/* ===================== SECTION FOURNISSEURS ===================== */}
      {activeTab === 'fournisseurs' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center gap-4 flex-wrap">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/40" />
              <input
                type="text"
                placeholder="Rechercher par raison sociale ou contact..."
                value={searchFournisseur}
                onChange={(e) => setSearchFournisseur(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0a1628]/80 border border-[#1a3a6a]/40 text-white placeholder:text-blue-400/30 focus:outline-none focus:border-blue-500/60"
              />
            </div>
            <button
              onClick={() => openFournisseurModal()}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-white font-semibold transition"
            >
              <Truck className="w-4 h-4" /> Nouveau fournisseur
            </button>
          </div>

          {loadingFournisseurs ? (
            <div className="py-20 text-center text-blue-400/30">Chargement...</div>
          ) : fournisseursFiltres.length === 0 ? (
            <div className="py-20 text-center text-blue-400/30">Aucun fournisseur trouvé</div>
          ) : (
            <div className="rounded-2xl border border-[#1a3a6a]/30 bg-[#0a1628]/60 overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-[#1a3a6a]/30">
                  <tr className="text-left text-xs font-semibold text-blue-400/50 uppercase tracking-widest">
                    <th className="px-5 py-3">Raison sociale</th>
                    <th className="px-5 py-3">Contact</th>
                    <th className="px-5 py-3">Téléphone</th>
                    <th className="px-5 py-3">Magasin</th>
                    <th className="px-5 py-3">Pays</th>
                    <th className="px-5 py-3 text-center">Actif</th>
                    <th className="px-5 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a3a6a]/15">
                  {fournisseursFiltres.map((fournisseur) => (
                    <tr key={fournisseur.id} className="hover:bg-blue-500/[0.04] transition">
                      <td className="px-5 py-3">
                        <div>
                          <p className="font-medium text-white">{fournisseur.raison_sociale}</p>
                          {fournisseur.adresse && <p className="text-xs text-blue-400/40 truncate max-w-xs">{fournisseur.adresse}</p>}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-blue-300/70">{fournisseur.contact || '—'}</td>
                      <td className="px-5 py-3 text-sm text-blue-300/70">{fournisseur.telephone || '—'}</td>
                      <td className="px-5 py-3 text-sm text-blue-300/70">{fournisseur.magasin?.nom || '—'}</td>
                      <td className="px-5 py-3 text-sm text-blue-300/70">{fournisseur.pays || '—'}</td>
                      <td className="px-5 py-3 text-center">
                        {fournisseur.actif ? (
                          <span className="text-emerald-400 text-xs bg-emerald-500/10 px-2 py-1 rounded-full">Actif</span>
                        ) : (
                          <span className="text-red-400 text-xs bg-red-500/10 px-2 py-1 rounded-full">Inactif</span>
                        )}
                       </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => openFournisseurModal(fournisseur)} className="p-2 text-blue-400 hover:bg-blue-500/10 rounded-lg">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button onClick={() => deleteFournisseur(fournisseur.id)} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg">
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
        </div>
      )}

      {/* ===================== MODAL CLIENT ===================== */}
      {clientModalOpen && (
        <>
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" onClick={() => setClientModalOpen(false)} />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md">
            <div className="bg-[#0a1628] border border-[#1a3a6a]/50 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  {editingClient ? <Edit className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                  {editingClient ? 'Modifier le client' : 'Nouveau client'}
                </h2>
                <button onClick={() => setClientModalOpen(false)} className="text-blue-400/40 hover:text-blue-300">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {error && <div className="bg-red-500/10 border border-red-500/20 text-red-300 text-xs p-3 rounded-xl whitespace-pre-wrap">{error}</div>}
              <form onSubmit={handleClientSubmit} className="space-y-4">
                <div><label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Nom *</label><input type="text" required value={clientForm.nom} onChange={e => setClientForm({...clientForm, nom: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white" /></div>
                <div><label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Prénom *</label><input type="text" required value={clientForm.prenom} onChange={e => setClientForm({...clientForm, prenom: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white" /></div>
                <div><label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Téléphone</label><input type="tel" value={clientForm.telephone} onChange={e => setClientForm({...clientForm, telephone: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white" /></div>
                <div><label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Email</label><input type="email" value={clientForm.email} onChange={e => setClientForm({...clientForm, email: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white" /></div>
                <div><label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Adresse</label><textarea rows={2} value={clientForm.adresse} onChange={e => setClientForm({...clientForm, adresse: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white" /></div>
                <div>
                  <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Magasin *</label>
                  <select
                    required
                    value={clientForm.magasin_id}
                    onChange={(e) => setClientForm({ ...clientForm, magasin_id: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white"
                  >
                    <option value="0">Sélectionner un magasin</option>
                    {magasins.map(m => (
                      <option key={m.id} value={m.id}>{m.nom}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-blue-400/60 uppercase">Compte actif</span>
                  <button type="button" onClick={() => setClientForm({...clientForm, actif: !clientForm.actif})} className={`relative w-10 h-5 rounded-full transition-colors ${clientForm.actif ? 'bg-emerald-500' : 'bg-gray-600'}`}>
                    <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${clientForm.actif ? 'left-5' : 'left-0.5'}`} />
                  </button>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setClientModalOpen(false)} className="flex-1 py-2 rounded-xl border border-[#1a3a6a]/40 text-blue-400/70 hover:bg-white/5">Annuler</button>
                  <button type="submit" disabled={submitting} className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
                    {submitting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
                    {editingClient ? 'Mettre à jour' : 'Créer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* ===================== MODAL FOURNISSEUR ===================== */}
      {fournisseurModalOpen && (
        <>
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40" onClick={() => setFournisseurModalOpen(false)} />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md">
            <div className="bg-[#0a1628] border border-[#1a3a6a]/50 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  {editingFournisseur ? <Edit className="w-5 h-5" /> : <Truck className="w-5 h-5" />}
                  {editingFournisseur ? 'Modifier le fournisseur' : 'Nouveau fournisseur'}
                </h2>
                <button onClick={() => setFournisseurModalOpen(false)} className="text-blue-400/40 hover:text-blue-300"><X className="w-5 h-5" /></button>
              </div>
              {error && <div className="bg-red-500/10 border border-red-500/20 text-red-300 text-xs p-3 rounded-xl whitespace-pre-wrap">{error}</div>}
              <form onSubmit={handleFournisseurSubmit} className="space-y-4">
                <div><label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Raison sociale *</label><input type="text" required value={fournisseurForm.raison_sociale} onChange={e => setFournisseurForm({...fournisseurForm, raison_sociale: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white" /></div>
                <div><label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Contact</label><input type="text" value={fournisseurForm.contact} onChange={e => setFournisseurForm({...fournisseurForm, contact: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white" /></div>
                <div><label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Téléphone</label><input type="tel" value={fournisseurForm.telephone} onChange={e => setFournisseurForm({...fournisseurForm, telephone: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white" /></div>
                <div><label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Email</label><input type="email" value={fournisseurForm.email} onChange={e => setFournisseurForm({...fournisseurForm, email: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white" /></div>
                <div><label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Adresse</label><textarea rows={2} value={fournisseurForm.adresse} onChange={e => setFournisseurForm({...fournisseurForm, adresse: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white" /></div>
                <div>
                  <label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Magasin *</label>
                  <select
                    required
                    value={fournisseurForm.magasin_id}
                    onChange={(e) => setFournisseurForm({ ...fournisseurForm, magasin_id: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white"
                  >
                    <option value="0">Sélectionner un magasin</option>
                    {magasins.map(m => (
                      <option key={m.id} value={m.id}>{m.nom}</option>
                    ))}
                  </select>
                </div>
                <div><label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Pays</label><input type="text" value={fournisseurForm.pays} onChange={e => setFournisseurForm({...fournisseurForm, pays: e.target.value})} className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white" /></div>
                <div><label className="block text-xs font-semibold text-blue-400/60 uppercase mb-1">Délai livraison (jours)</label><input type="number"
                  value={fournisseurForm.delai_livraison}
                  onChange={(e) => {
                    const val = e.target.value === '' ? 0 : parseInt(e.target.value);
                    setFournisseurForm({ ...fournisseurForm, delai_livraison: val });
                  }}   className="w-full px-3 py-2 rounded-xl bg-[#071020] border border-[#1a3a6a]/40 text-white" /></div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-blue-400/60 uppercase">Fournisseur actif</span>
                  <button type="button" onClick={() => setFournisseurForm({...fournisseurForm, actif: !fournisseurForm.actif})} className={`relative w-10 h-5 rounded-full transition-colors ${fournisseurForm.actif ? 'bg-emerald-500' : 'bg-gray-600'}`}>
                    <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${fournisseurForm.actif ? 'left-5' : 'left-0.5'}`} />
                  </button>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setFournisseurModalOpen(false)} className="flex-1 py-2 rounded-xl border border-[#1a3a6a]/40 text-blue-400/70 hover:bg-white/5">Annuler</button>
                  <button type="submit" disabled={submitting} className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
                    {submitting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
                    {editingFournisseur ? 'Mettre à jour' : 'Créer'}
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