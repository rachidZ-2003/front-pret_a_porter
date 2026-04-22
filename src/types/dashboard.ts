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

export interface MouvementStockRecap {
  id: string;
  date_heure: string;
  type: 'entree' | 'sortie' | 'ajustement_positif' | 'ajustement_negatif' | 'retour_client';
  declinaison_info: {
    article: string;
    taille: string;
    coloris: string;
    code_barres: string;
  };
  quantite: number;
  quantite_avant: number;
  quantite_apres: number;
  utilisateur_nom: string;
  motif?: string;
}

export interface DashboardData {
  stats: DashboardStats;
  mouvements_recents: MouvementStockRecap[];
  alertes_stock: {
    id: string;
    article: string;
    taille: string;
    coloris: string;
    stock_actuel: number;
    stock_minimum: number;
  }[];
  top_articles: {
    id: string;
    designation: string;
    quantite_vendue: number;
    ca: number;
  }[];
}