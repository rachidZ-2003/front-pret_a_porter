// src/api/apiClient.ts
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";



const TOKEN_KEYS = {
  access: "access_token",
  refresh: "refresh_token",
} as const;

export const tokenStorage = {
  getAccess: () => localStorage.getItem(TOKEN_KEYS.access),
  getRefresh: () => localStorage.getItem(TOKEN_KEYS.refresh),
  setTokens: (access: string, refresh: string) => {
    localStorage.setItem(TOKEN_KEYS.access, access);
    localStorage.setItem(TOKEN_KEYS.refresh, refresh);
  },
  setAccess: (access: string) => localStorage.setItem(TOKEN_KEYS.access, access),
  clear: () => {
    localStorage.removeItem(TOKEN_KEYS.access);
    localStorage.removeItem(TOKEN_KEYS.refresh);
  },
};

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStorage.getRefresh();
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: refreshToken }),
    });

    if (!res.ok) {
      tokenStorage.clear();
      return null;
    }

    const data = await res.json();
    tokenStorage.setAccess(data.access);
    return data.access;
  } catch {
    tokenStorage.clear();
    return null;
  }
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  endpoint: string,
  body?: unknown,
  options: { public?: boolean } = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  if (!options.public) {
    const token = tokenStorage.getAccess();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

 // Gestion automatique du refresh token
if (response.status === 401 && !options.public) {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  console.log("ACCESS TOKEN USED:", tokenStorage.getAccess());
  const newToken = await refreshPromise;

  if (newToken) {
    // Refresh réussi → on met à jour le token et on réessaie la requête
    tokenStorage.setAccess(newToken);
    const retryHeaders: HeadersInit = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${tokenStorage.getAccess()}`,
    };
    response = await fetch(url, {
      method,
      headers: retryHeaders,
      body: body ? JSON.stringify(body) : undefined,
    });
    // Si la nouvelle requête réussit, on continue normalement (ne pas déconnecter)
  } else {
    // 🔥 Refresh échoué → déconnexion
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      window.location.href = '/';
    }
    throw new ApiError(401, 'Session expirée, veuillez vous reconnecter.');
  }
}
  if (!response.ok) {
    let detail = `Erreur ${response.status}`;
    try {
      const err = await response.json();
      detail = err?.detail ?? JSON.stringify(err);
    } catch {}
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const apiClient = {
  get: <T>(endpoint: string, options?: { public?: boolean }) =>
    request<T>("GET", endpoint, undefined, options),
  post: <T>(endpoint: string, body?: unknown, options?: { public?: boolean }) =>
    request<T>("POST", endpoint, body, options),
  put: <T>(endpoint: string, body?: unknown, options?: { public?: boolean }) =>
    request<T>("PUT", endpoint, body, options),
  patch: <T>(endpoint: string, body?: unknown, options?: { public?: boolean }) =>
    request<T>("PATCH", endpoint, body, options),
  delete: <T = void>(endpoint: string, options?: { public?: boolean }) =>
    request<T>("DELETE", endpoint, undefined, options),
};


async function requestFormData<T>(
  method: "POST" | "PUT" | "PATCH",
  endpoint: string,
  formData: FormData,
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  // ⚠️ Pas de Content-Type → le navigateur gère le boundary automatiquement
  const headers: HeadersInit = {};
  const token = tokenStorage.getAccess();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response = await fetch(url, {
    method,
    headers,
    credentials: "include",
    body: formData,
  });

  // Même logique de refresh que dans `request`
  if (response.status === 401) {
    if (!refreshPromise) {
      refreshPromise = refreshAccessToken().finally(() => {
        refreshPromise = null;
    
      });
    }
    const newToken = await refreshPromise;
    if (newToken) {
      tokenStorage.setAccess(newToken);
      response = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${tokenStorage.getAccess()}` },
        credentials: "include",
        body: formData,
      });
    }
    // Refresh échoué → déconnexion
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      window.location.href = '/';
    }
  }

  if (!response.ok) {
    let detail = `Erreur ${response.status}`;
    try {
      const err = await response.json();
      detail = err?.detail ?? JSON.stringify(err);
    } catch {}
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}



// Exporter avec les autres méthodes
export const apiClients = {
  get:    <T>(ep: string, opts?: { public?: boolean }) => request<T>("GET", ep, undefined, opts),
  post:   <T>(ep: string, body?: unknown, opts?: { public?: boolean }) => request<T>("POST", ep, body, opts),
  put:    <T>(ep: string, body?: unknown, opts?: { public?: boolean }) => request<T>("PUT", ep, body, opts),
  patch:  <T>(ep: string, body?: unknown, opts?: { public?: boolean }) => request<T>("PATCH", ep, body, opts),
  delete: <T>(ep: string, opts?: { public?: boolean }) => request<T>("DELETE", ep, undefined, opts),
  postForm: <T>(ep: string, fd: FormData) => requestFormData<T>("POST", ep, fd),
  putForm:  <T>(ep: string, fd: FormData) => requestFormData<T>("PUT", ep, fd),
  patchForm: <T>(ep: string, fd: FormData) => requestFormData<T>("PATCH", ep, fd),
};

/**
 * =============================================================================
 * SERVICE API — Pret à Porter
 * =============================================================================
 * Centralise tous les appels vers le backend Django.
 * Lit le token JWT depuis localStorage et l'injecte automatiquement.
 * =============================================================================
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

// ─── Helper fetch avec JWT ─────────────────────────────────────────────────

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });

  if (res.status === 401) {
    // Token expiré → on tente un refresh automatique
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      // Rejouer la requête originale avec le nouveau token
      const newToken = localStorage.getItem('access_token');
      const retry = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${newToken}`,
          ...(options.headers ?? {}),
        },
      });
      if (!retry.ok) throw new ApiError(retry.status, await retry.text());
      return retry.json();
    }
    // Refresh échoué → déconnexion
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      window.location.href = '/';
    }
    throw new ApiError(401, 'Session expirée');
  }

  if (!res.ok) {
    const body = await res.text();
    throw new ApiError(res.status, body);
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;

  return res.json();
}

async function tryRefreshToken(): Promise<boolean> {
  const refresh = localStorage.getItem('refresh_token');
  if (!refresh) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    localStorage.setItem('access_token', data.access);
    return true;
  } catch {
    return false;
  }
}



// ─── Pagination DRF ────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// =============================================================================
// AUTH
// =============================================================================

export interface LoginPayload {
  email: string;
  mot_de_passe: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: UtilisateurLecture;
  etape?: '2fa_requis';
  token_temporaire?: string;
  methode?: string;
}

// =============================================================================
// TYPES — Administration
// =============================================================================

export interface MagasinResume {
  id: string;
  nom: string;
  devise: string;
}

export interface RoleResume {
  id: string;
  libelle: string;
}

export interface UtilisateurLecture {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: RoleResume | null;
  magasin: MagasinResume | null;
  actif: boolean;
  deux_facteurs_actif: boolean;
  deux_facteurs_methode: string;
  derniere_connexion: string | null;
  date_creation: string;
}

// =============================================================================
// TYPES — Catalogue
// =============================================================================

export interface Declinaison {
  id: string;
  article: string;
  taille: string;
  coloris: string;
  code_barres: string;
  stock_actuel: number;
  stock_minimum: number;
  stock_maximum: number | null;
  prix_effectif: string;
  en_alerte_stock: boolean;
  actif: boolean;
  qr_code_data_url: string | null;
}

export interface DeclinaisonPOS {
  id: string;
  reference_article: string;
  designation_article: string;
  taille: string;
  coloris: string;
  code_barres: string;
  stock_actuel: number;
  prix_effectif: string;
}

export interface Article {
  id: string;
  reference: string;
  designation: string;
  description: string;
  marque: { id: string; nom: string };
  categorie: { id: string; libelle: string };
  collection: string | null;
  prix_vente_ttc: string;
  taux_tva: string;
  genre: string;
  actif: boolean;
  photo: string | null;
  date_ajout: string;
  declinaisons: DeclinaisonPOS[];
}

export interface MouvementStock {
  id: string;
  declinaison: string;
  declinaison_info: {
    article: string;
    taille: string;
    coloris: string;
    code_barres: string;
  };
  type: 'entree' | 'sortie' | 'ajustement_positif' | 'ajustement_negatif' | 'retour_client';
  quantite: number;
  quantite_avant: number;
  quantite_apres: number;
  motif: string;
  date_heure: string;
  utilisateur: string | null;
  utilisateur_nom: string;
  source: Record<string, unknown> | null;
}

// =============================================================================
// TYPES — Ventes
// =============================================================================

export interface Vente {
  id: string;
  numero_bon: string;
  date_heure: string;
  statut: 'validee' | 'retournee';
  statut_display: string;
  total_ht: string;
  montant_tva: string;
  montant_remise: string;
  total_ttc: string;
  montant_paye: string;
  montant_rendu: string;
  vendeur: string;
  vendeur_nom: string;
  client: string | null;
  client_nom: string;
  session_caisse: string;
  magasin: string;
  lignes: LigneVente[];
  paiements: Paiement[];
}

export interface LigneVente {
  id: string;
  declinaison: string;
  declinaison_info: {
    designation: string;
    reference: string;
    taille: string;
    coloris: string;
    code_barres: string;
    photo: string | null;
  };
  quantite: number;
  prix_unitaire_ttc: string;
  taux_tva: string;
  remise_ligne: string;
  total_ligne_ttc: string;
}

export interface Paiement {
  id: string;
  mode_paiement: string;
  mode_display: string;
  montant: string;
  reference: string;
  date_heure: string;
  statut: string;
}

export interface SessionCaisse {
  id: string;
  caisse: string;
  caisse_libelle: string;
  vendeur: string;
  vendeur_nom: string;
  date_ouverture: string;
  date_fermeture: string | null;
  fond_caisse: string;
  total_encaisse: string;
  total_especes: string;
  total_carte: string;
  statut: 'ouverte' | 'fermee';
}

// =============================================================================
// TYPES — Clients
// =============================================================================

export interface Client {
  id: string;
  nom: string;
  prenom: string;
  nom_complet: string;
  telephone: string | null;
  email: string | null;
  points_fidelite: number;
  niveau_fidelite: string;
  numero_carte_fidelite: string | null;
  actif: boolean;
  avoirs_actifs: { nombre: number; total_disponible: number };
}

// =============================================================================
// TYPES — Dashboard (agrégé côté frontend)
// =============================================================================

export interface DashboardStats {
  date: string;
  total_ventes: number;
  ca_ttc: number;
  ca_ht: number;
  nombre_transactions: number;
  panier_moyen: number;
  ventes_par_mode_paiement: {
    especes: number;
    carte: number;
    mobile_money: number;
    avoir: number;
  };
}

export interface AlerteStock {
  id: string;
  article: string;
  taille: string;
  coloris: string;
  stock_actuel: number;
  stock_minimum: number;
}

export interface TopArticle {
  id: string;
  designation: string;
  quantite_vendue: number;
  ca: number;
}

export interface DashboardData {
  stats: DashboardStats;
  mouvements_recents: MouvementStock[];
  alertes_stock: AlerteStock[];
  top_articles: TopArticle[];
}

// =============================================================================
// API ENDPOINTS
// =============================================================================

export const CatalogueAPI = {
  articles: {
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return apiFetch<PaginatedResponse<Article>>(`/catalogue/articles/${qs}`);
    },
    get: (id: string) => apiFetch<Article>(`/catalogue/articles/${id}/`),
    create: (data: Partial<Article>) =>
      apiFetch<Article>('/catalogue/articles/', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<Article>) =>
      apiFetch<Article>(`/catalogue/articles/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) =>
      apiFetch<void>(`/catalogue/articles/${id}/`, { method: 'DELETE' }),
  },

  declinaisons: {
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return apiFetch<PaginatedResponse<Declinaison>>(`/catalogue/declinaisons/${qs}`);
    },
    parCodeBarres: (code: string) =>
      apiFetch<Declinaison>(`/catalogue/declinaisons/par-code-barres/?code_barres=${code}`),
    alertes: () =>
      apiFetch<PaginatedResponse<Declinaison>>(
        '/catalogue/declinaisons/?en_alerte_stock=true'
      ),
  },

  mouvementsStock: {
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return apiFetch<PaginatedResponse<MouvementStock>>(`/catalogue/mouvements-stock/${qs}`);
    },
  },
};

export const VentesAPI = {
  ventes: {
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return apiFetch<PaginatedResponse<Vente>>(`/ventes/ventes/${qs}`);
    },
    get: (id: string) => apiFetch<Vente>(`/ventes/ventes/${id}/`),
    create: (data: unknown) =>
      apiFetch<Vente>('/ventes/ventes/', { method: 'POST', body: JSON.stringify(data) }),
    ticket: (id: string) => apiFetch<{ ticket: Vente }>(`/ventes/ventes/${id}/ticket/`),
  },

  sessions: {
    list: () => apiFetch<PaginatedResponse<SessionCaisse>>('/ventes/sessions-caisse/'),
    ouvrir: (data: { caisse: string; fond_caisse: number }) =>
      apiFetch<SessionCaisse>('/ventes/sessions-caisse/', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    fermer: (id: string, data: { montant_especes_compte: number; observation?: string }) =>
      apiFetch<SessionCaisse>(`/ventes/sessions-caisse/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
  },
};

export const ClientsAPI = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return apiFetch<PaginatedResponse<Client>>(`/clients/clients/${qs}`);
  },
  get: (id: string) => apiFetch<Client>(`/clients/clients/${id}/`),
  create: (data: Partial<Client>) =>
    apiFetch<Client>('/clients/clients/', { method: 'POST', body: JSON.stringify(data) }),
  search: (terme: string) =>
    apiFetch<PaginatedResponse<Client>>(`/clients/clients/?search=${encodeURIComponent(terme)}`),
};

export const AdministrationAPI = {
  utilisateurs: {
    list: () => apiFetch<PaginatedResponse<UtilisateurLecture>>('/administration/utilisateurs/'),
    get: (id: string) => apiFetch<UtilisateurLecture>(`/administration/utilisateurs/${id}/`),
    me: () => apiFetch<UtilisateurLecture>('/administration/utilisateurs/me/'),
  },
  magasins: {
    list: () => apiFetch<PaginatedResponse<MagasinResume>>('/administration/magasins/'),
  },
};

// =============================================================================
// DASHBOARD — Agrégation depuis les endpoints existants
// =============================================================================
export async function fetchDashboardData(magasinId?: string): Promise<DashboardData> {
  // 1. Début et fin du mois en cours
  const today = new Date();
  const debutMois = new Date(today.getFullYear(), today.getMonth(), 1);
  const finMois = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59); // dernier jour à 23:59:59

  const debut = debutMois.toISOString().split('T')[0];
  const fin = finMois.toISOString().split('T')[0];

  // 2. Paramètres avec plage de dates
  const params: Record<string, string> = {
    date_heure__gte: debut,
    date_heure__lte: fin,
    ordering: '-date_heure',
    page_size: '1000', // augmenter la limite pour récupérer toutes les ventes du mois
  };
  if (magasinId) params['magasin'] = magasinId;

  // 3. Appels API
  const [ventesRes, mouvementsRes, declinaisonsRes] = await Promise.all([
    VentesAPI.ventes.list(params).catch(() => ({ results: [], count: 0, next: null, previous: null })),
    CatalogueAPI.mouvementsStock.list({ ordering: '-date_heure', page_size: '20' }).catch(() => ({ results: [], count: 0, next: null, previous: null })),
    CatalogueAPI.declinaisons.list({ en_alerte_stock: 'true', page_size: '50' }).catch(() => ({ results: [], count: 0, next: null, previous: null })),
  ]);

  const ventes = ventesRes.results;

  // 4. Calculs (inchangés)
  const ca_ttc = ventes.reduce((sum, v) => sum + parseFloat(v.total_ttc), 0);
  const ca_ht = ventes.reduce((sum, v) => sum + parseFloat(v.total_ht), 0);

  const paiementsParMode = { especes: 0, carte: 0, mobile_money: 0, avoir: 0 };
  let totalPaiements = 0;
  for (const vente of ventes) {
    for (const p of vente.paiements ?? []) {
      const montant = parseFloat(p.montant);
      totalPaiements += montant;
      if (p.mode_paiement === 'especes') paiementsParMode.especes += montant;
      else if (p.mode_paiement === 'carte') paiementsParMode.carte += montant;
      else if (p.mode_paiement === 'mobile_money') paiementsParMode.mobile_money += montant;
      else if (p.mode_paiement === 'avoir') paiementsParMode.avoir += montant;
    }
  }
  const pct = (n: number) => (totalPaiements > 0 ? Math.round((n / totalPaiements) * 100) : 0);

  // Top articles
  const artMap = new Map<string, { designation: string; quantite: number; ca: number }>();
  for (const vente of ventes) {
    for (const ligne of vente.lignes ?? []) {
      const key = ligne.declinaison_info?.designation ?? ligne.declinaison;
      const existing = artMap.get(key) ?? { designation: key, quantite: 0, ca: 0 };
      existing.quantite += ligne.quantite;
      existing.ca += parseFloat(ligne.total_ligne_ttc);
      artMap.set(key, existing);
    }
  }
  const topArticles = Array.from(artMap.entries())
    .map(([id, v]) => ({ id, designation: v.designation, quantite_vendue: v.quantite, ca: v.ca }))
    .sort((a, b) => b.quantite_vendue - a.quantite_vendue)
    .slice(0, 5);

  // Alertes stock
  const alertes = declinaisonsRes.results.map((d) => ({
    id: d.id,
    article: d.taille ? `${d.taille} / ${d.coloris}` : d.coloris,
    taille: d.taille,
    coloris: d.coloris,
    stock_actuel: d.stock_actuel,
    stock_minimum: d.stock_minimum,
  }));

  return {
    stats: {
      date: today.toISOString(),
      total_ventes: ventes.length,
      ca_ttc,
      ca_ht,
      nombre_transactions: ventesRes.count,
      panier_moyen: ventes.length > 0 ? ca_ttc / ventes.length : 0,
      ventes_par_mode_paiement: {
        especes: pct(paiementsParMode.especes),
        carte: pct(paiementsParMode.carte),
        mobile_money: pct(paiementsParMode.mobile_money),
        avoir: pct(paiementsParMode.avoir),
      },
    },
    mouvements_recents: mouvementsRes.results,
    alertes_stock: alertes,
    top_articles: topArticles,
  };
}