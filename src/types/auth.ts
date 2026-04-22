// src/types/auth.ts - Version simplifiée et stable

export interface AuthLoginPayload {
  email: string;
  mot_de_passe: string;
}

// Réponse unifiée pour login (étape 1)
export interface AuthLoginResponse {
  access?: string;           // présent seulement si connexion directe
  refresh?: string;          // présent seulement si connexion directe
  role?: {
    id: number;
    nom: "admin" | "vendeur";
  };
  user?: UtilisateurLecture;
  etape?: "2fa_requis";
  token_temporaire?: string;
  methode?: "totp" | "sms" | "email";
}

// Réponse pour vérification 2FA (étape 2)
export interface Verify2FAResponse {
  access: string;
  refresh: string;
  role?: {
    id: number;
    libelle: "admin" | "vendeur";
  };
  user: UtilisateurLecture;
}

// Pour l'activation 2FA
export interface Activer2FAResponse {
  secret: string;
  otp_auth_url: string;
  qr_code_data_url: string;
  methode: string;
}

export interface Confirmer2FAResponse {
  detail: string;
  codes_secours: string[];
  role?: {
    id: number;
    libelle: "admin" | "vendeur";
  };
}

// Utilisateur (utilisé dans les réponses)
export interface UtilisateurLecture {
  readonly id: string;
  readonly nom: string;
  readonly prenom: string;
  readonly email: string;
  readonly role: { id: string; libelle: string } | null;
  readonly magasin: { id: string; nom: string; devise: string } | null;
  readonly actif: boolean;
  readonly deux_facteurs_actif: boolean;
  readonly deux_facteurs_methode: "totp" | "sms" | "email" | null;
  readonly derniere_connexion: string | null;
  readonly date_creation: string;
}