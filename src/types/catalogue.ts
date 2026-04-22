export interface ArticleSimple {
  id: string;
  reference: string;
  designation: string;
}

export interface DeclinaisonSimple {
  id: string;
  taille: string;
  coloris: string;
  code_barres: string;
  stock_actuel: number;
  stock_minimum: number;
}