'use client';
import { useEffect, useState } from 'react';
import { Edit, Trash2, Package, ChevronUp, ChevronDown, Minus, PencilIcon, ImageIcon } from 'lucide-react';
import Image from 'next/image';
import { apiClient } from "../../../../src/api/apiClient";

interface Produit {
  id: string;
  reference: string;
  designation: string;
  photo?: string;
  marque: { nom: string };
  categorie: { libelle: string };
  prix_vente_ttc: number;
  declinaisons: any[];
  actif: boolean;
  photo_url?: string;
}


type SortField = 'designation' | 'reference' | 'prix_vente_ttc' | 'stock';
type SortDir = 'asc' | 'desc';



export default function ProduitsTable({
  searchTerm,
  onEdit,
}: {
  searchTerm: string;
  onEdit: (p: Produit) => void;
}) {
  const [produits, setProduits] = useState<Produit[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<SortField>('designation');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [deletingId, setDeletingId] = useState<string | null>(null);


  
  /* ── Fetch ── */
  const fetchProduits = async () => {
    setLoading(true);
    try {
    const data = await apiClient.get<{
      results: Produit[];
    }>("/catalogue/articles/");
    setProduits(data.results ?? data);
  } catch (err) {
    console.error("Erreur chargement produits :", err);
  } finally {
    setLoading(false);
  }
  };

  useEffect(() => { fetchProduits(); }, []);

  /* ── Tri ── */
  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <Minus className="w-3 h-3 opacity-20" />;
    return sortDir === 'asc'
      ? <ChevronUp className="w-3 h-3 text-blue-400" />
      : <ChevronDown className="w-3 h-3 text-blue-400" />;
  };

  /* ── Filtre + tri ── */
  const filtered = produits
    .filter((p) => {
      const q = searchTerm.toLowerCase();
      return (
        p.designation.toLowerCase().includes(q) ||
        p.reference.toLowerCase().includes(q) ||
        p.marque?.nom?.toLowerCase().includes(q) ||
        p.categorie?.libelle?.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      let va: any, vb: any;
      if (sortField === 'stock') {
        va = a.declinaisons.reduce((s: number, d: any) => s + (d.stock_actuel || 0), 0);
        vb = b.declinaisons.reduce((s: number, d: any) => s + (d.stock_actuel || 0), 0);
      } else {
        va = a[sortField];
        vb = b[sortField];
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });

  
  /* ── Loading skeleton ── */
  if (loading) {
    return (
      <div className="rounded-3xl border border-[#1a3a6a]/40 overflow-hidden bg-[#0b1e3a]/60 backdrop-blur-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#1a3a6a]/40">
                {['Produit', 'Référence', 'Catégorie', 'Marque', 'Prix TTC', 'Stock', 'Actions'].map((h) => (
                  <th key={h} className="py-4 px-5 text-left text-xs font-semibold tracking-widest uppercase text-blue-500/50">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="border-b border-[#1a3a6a]/20">
                  {[200, 100, 120, 90, 80, 60, 60].map((w, j) => (
                    <td key={j} className="py-4 px-5">
                      <div
                        className="h-4 rounded-full bg-blue-900/40 animate-pulse"
                        style={{ width: w, animationDelay: `${i * 80}ms` }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  /* ── Vide ── */
  if (filtered.length === 0) {
    return (
      <div className="rounded-3xl border border-[#1a3a6a]/40 bg-[#0b1e3a]/60 backdrop-blur-sm py-24 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-4">
          <Package className="w-8 h-8 text-blue-400/40" />
        </div>
        <p className="text-blue-400/40 text-sm">
          {searchTerm ? `Aucun résultat pour « ${searchTerm} »` : 'Aucun produit dans le catalogue'}
        </p>
      </div>
    );
  }

  /* ── Table ── */
  const thClass = "py-4 px-5 text-left text-xs font-semibold tracking-widest uppercase text-blue-500/50 select-none";
  const thSortClass = `${thClass} cursor-pointer hover:text-blue-400 transition-colors`;

  return (
    <div className="rounded-3xl border border-[#1a3a6a]/40 overflow-hidden bg-[#0b1e3a]/60 backdrop-blur-sm">
      {/* Compteur */}
      <div className="px-5 py-3 border-b border-[#1a3a6a]/30 flex items-center justify-between">
        <p className="text-xs text-blue-400/40 font-mono">
          {filtered.length} produit{filtered.length > 1 ? 's' : ''}
          {searchTerm && ` · filtre : "${searchTerm}"`}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#1a3a6a]/40 bg-[#071525]/60">
              <th
                className={thSortClass}
                onClick={() => toggleSort('designation')}
              >
                <span className="flex items-center gap-1.5">Produit <SortIcon field="designation" /></span>
              </th>
              <th
                className={thSortClass}
                onClick={() => toggleSort('reference')}
              >
                <span className="flex items-center gap-1.5">Référence <SortIcon field="reference" /></span>
              </th>
              <th className={thClass}>Catégorie</th>
              <th className={thClass}>Marque</th>
              <th
                className={`${thSortClass} text-right`}
                onClick={() => toggleSort('prix_vente_ttc')}
              >
                <span className="flex items-center justify-end gap-1.5">Prix TTC <SortIcon field="prix_vente_ttc" /></span>
              </th>
              <th
                className={`${thSortClass} text-center`}
                onClick={() => toggleSort('stock')}
              >
                <span className="flex items-center justify-center gap-1.5">Stock <SortIcon field="stock" /></span>
              </th>
              <th className={`${thClass} text-center`}>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filtered.map((produit, idx) => {
                    const imageUrl = produit.photo
            ? produit.photo.startsWith("http")
              ? produit.photo
              : produit.photo.startsWith("/media/")
                ? `http://localhost:8000${produit.photo}`
                : `http://localhost:8000/media/${produit.photo}`
            : null;
              console.log("PHOTO =", produit.photo);

              const stockTotal = produit.declinaisons.reduce(
                (acc: number, d: any) => acc + (d.stock_actuel || 0),
                0
              );
              const stockMin = produit.declinaisons.reduce(
                (acc: number, d: any) => acc + (d.stock_minimum || 0),
                0
              );
              const enAlerte = stockTotal > 0 && stockTotal <= stockMin;
              const horsStock = stockTotal === 0;

              return (
               <tr
                  key={produit.id}
                  className="border-b border-[#1a3a6a]/20 last:border-0 hover:bg-blue-500/[0.04] transition-colors duration-150 group"
                  style={{ animationDelay: `${idx * 30}ms` }}
                >
                  {/* Produit */}
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      {/* Miniature */}
                      {produit.photo ? (
                       <div className="relative w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 border border-white/10">
                        <img src={produit.photo} alt={produit.designation} className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
                        <Package className="w-5 h-5 text-blue-400/50" />
                      </div>
                      )}
                      <div>
                        <p className="font-medium text-white text-sm leading-tight">{produit.designation}</p>
                        {!produit.actif && (
                          <span className="text-[10px] font-medium text-red-400/70 bg-red-500/10 px-1.5 py-0.5 rounded-md">
                            Inactif
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Référence */}
                  <td className="px-5 py-3.5">
                    <span className="font-mono text-xs text-blue-300/70 bg-blue-500/10 px-2.5 py-1 rounded-lg border border-blue-500/10">
                      {produit.reference}
                    </span>
                  </td>

                  {/* Catégorie */}
                  <td className="px-5 py-3.5 text-sm text-blue-400/60">
                    {produit.categorie?.libelle ?? '—'}
                  </td>

                  {/* Marque */}
                  <td className="px-5 py-3.5 text-sm text-blue-400/60">
                    {produit.marque?.nom ?? '—'}
                  </td>

                  {/* Prix */}
                  <td className="px-5 py-3.5 text-right">
                    <span className="font-semibold text-sm text-emerald-400">
                   {Number(produit.prix_vente_ttc).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} &nbsp;
                      <span className="text-emerald-400/50 text-xs ml-1 font-normal">Franc CFA</span>
                    </span>
                  </td>

                  {/* Stock */}
                  <td className="px-5 py-3.5 text-center">
                    <span className={`
                      inline-flex items-center justify-center min-w-[2.5rem] px-2.5 py-1
                      rounded-lg text-xs font-bold border
                      ${horsStock
                        ? 'bg-red-500/10 text-red-400 border-red-500/20'
                        : enAlerte
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      }
                    `}>
                      {stockTotal}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-center gap-1">
                       <button
                      onClick={() => onEdit(produit)}
                      title="Modifier"
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-blue-400/50 hover:text-blue-300 hover:bg-blue-500/15 border border-transparent hover:border-blue-500/20 transition cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span className="text-xs font-medium">Modifier</span>
                    </button>
                     
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}