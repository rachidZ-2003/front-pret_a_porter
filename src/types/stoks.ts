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
  motif?: string;
  date_heure: string;
  utilisateur_nom: string;
  source?: any;
}

export interface DeclinaisonQR {
  id: string;
  code_barres: string;
  qr_code_data_url: string;
}