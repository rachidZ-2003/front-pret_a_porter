export interface VenteResume {
  id: string;
  numero_bon: string;
  date_heure: string;
  total_ttc: number;
  client_nom?: string;
  vendeur_nom: string;
}