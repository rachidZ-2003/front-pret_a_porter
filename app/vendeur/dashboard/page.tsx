'use client';
import { useEffect, useState, useCallback } from 'react';
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  ShoppingCart,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Package,
  BarChart2,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import { fetchDashboardData, DashboardData, ApiError } from '../../../src/api/apiClient';

// ─── Helpers ────────────────────────────────────────────────────────────────
function formatXOF(amount: number): string {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(amount);
}

function formatHeure(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

// ─── Types de mouvement ──────────────────────────────────────────────────────
const MOUVEMENT_CONFIG = {
  sortie:             { label: 'Sortie',    colorClass: 'text-red-400',     dotClass: 'bg-red-400',     icon: ArrowDownRight },
  entree:             { label: 'Entrée',    colorClass: 'text-emerald-400', dotClass: 'bg-emerald-400', icon: ArrowUpRight   },
  ajustement_positif: { label: 'Ajust. +', colorClass: 'text-sky-400',     dotClass: 'bg-sky-400',     icon: ArrowUpRight   },
  ajustement_negatif: { label: 'Ajust. −', colorClass: 'text-orange-400',  dotClass: 'bg-orange-400',  icon: ArrowDownRight },
  retour_client:      { label: 'Retour',   colorClass: 'text-violet-400',  dotClass: 'bg-violet-400',  icon: ArrowUpRight   },
} as const;

// ─── Variantes de stat cards ─────────────────────────────────────────────────
type StatVariant = 'amber' | 'blue' | 'orange' | 'green';

const STAT_VARIANTS: Record<StatVariant, {
  border: string;
  iconBg: string;
  iconColor: string;
  trendColor: string;
  trendBorder: string;
}> = {
  amber:  { border: 'border-amber-500/20',   iconBg: 'bg-amber-500/15',   iconColor: 'text-amber-400',   trendColor: 'text-amber-500/60',   trendBorder: 'border-amber-500/15'  },
  blue:   { border: 'border-sky-500/20',     iconBg: 'bg-sky-500/15',     iconColor: 'text-sky-400',     trendColor: 'text-sky-500/60',     trendBorder: 'border-sky-500/15'    },
  orange: { border: 'border-orange-500/20',  iconBg: 'bg-orange-500/15',  iconColor: 'text-orange-400',  trendColor: 'text-orange-500/60',  trendBorder: 'border-orange-500/15' },
  green:  { border: 'border-emerald-500/20', iconBg: 'bg-emerald-500/15', iconColor: 'text-emerald-400', trendColor: 'text-emerald-500/60', trendBorder: 'border-emerald-500/15'},
};

// ─── StatCard ────────────────────────────────────────────────────────────────
function StatCard({
  label,
  value,
  sub,
  trend,
  icon,
  variant,
  loading,
}: {
  label: string;
  value: string;
  sub?: string;
  trend?: string;
  icon: React.ReactNode;
  variant: StatVariant;
  loading?: boolean;
}) {
  const v = STAT_VARIANTS[variant];
  return (
   <div
  className={`
    relative overflow-hidden
    bg-gradient-to-br from-[#0f2d56] to-[#0a1f3e]
    border ${v.border}
    hover:border-opacity-50
    rounded-2xl p-7          {/* ← changé : p-5 → p-7 */}
    transition-all duration-200 shadow-lg
    group
  `}
>
      {/* Icon badge */}
      <div className={`absolute top-4 right-4 w-9 h-9 rounded-xl ${v.iconBg} ${v.iconColor} flex items-center justify-center flex-shrink-0`}>
        {icon}
      </div>

      {/* Label */}
      <p className="text-[11px] font-semibold tracking-widest text-blue-400/70 uppercase mb-3">{label}</p>

      {/* Value */}
      {loading ? (
        <div className="h-9 bg-[#1a4480]/40 animate-pulse rounded-xl w-3/4 mb-3" />
      ) : (
        <p className="text-3xl font-semibold text-white leading-none mb-3">
          {value}
          {sub && <span className="text-sm text-blue-300/70 ml-2 font-normal">{sub}</span>}
        </p>
      )}

      {/* Trend */}
      {trend && (
        <div className={`flex items-center gap-1.5 pt-3 border-t ${v.trendBorder}`}>
          <Activity className={`w-3 h-3 ${v.trendColor}`} />
          <span className={`text-[11px] ${v.trendColor}`}>{trend}</span>
        </div>
      )}
    </div>
  );
}

// ─── PanelHeader ─────────────────────────────────────────────────────────────
function PanelHeader({
  title,
  icon,
  iconVariant = 'blue',
  badge,
  action,
}: {
  title: string;
  icon: React.ReactNode;
  iconVariant?: 'blue' | 'orange' | 'green' | 'amber';
  badge?: number;
  action?: React.ReactNode;
}) {
  const iconColors: Record<string, string> = {
    blue:   'bg-sky-500/15 text-sky-400',
    orange: 'bg-orange-500/15 text-orange-400',
    green:  'bg-emerald-500/15 text-emerald-400',
    amber:  'bg-amber-500/15 text-amber-400',
  };
  return (
    <div className="flex items-center justify-between mb-5">
      <div className="flex items-center gap-3">
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${iconColors[iconVariant]}`}>
          {icon}
        </div>
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        {badge !== undefined && badge > 0 && (
          <span className="bg-orange-400/20 text-orange-400 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
            {badge}
          </span>
        )}
      </div>
      {action}
    </div>
  );
}

// ─── SkeletonRow ─────────────────────────────────────────────────────────────
function SkeletonRow() {
  return (
    <div className="flex items-center justify-between bg-[#0f2d56]/30 rounded-xl p-4 gap-4 animate-pulse">
      <div className="flex items-center gap-3 flex-1">
        <div className="w-2 h-2 rounded-full bg-[#1a4480] flex-shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="h-3 bg-[#1a4480]/60 rounded-xl w-3/4" />
          <div className="h-2.5 bg-[#1a4480]/40 rounded-xl w-1/2" />
        </div>
      </div>
      <div className="space-y-2 text-right flex-shrink-0 w-20">
        <div className="h-3 bg-[#1a4480]/60 rounded-xl" />
        <div className="h-2.5 bg-[#1a4480]/40 rounded-xl" />
      </div>
    </div>
  );
}

// ─── Page principale ─────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const userName =
    typeof window !== 'undefined'
      ? (() => {
          try {
            const user = JSON.parse(localStorage.getItem('user') ?? '{}');
            return user.prenom ?? 'Admin';
          } catch {
            return 'Admin';
          }
        })()
      : 'Admin';

  const charger = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError(null);
    try {
      const result = await fetchDashboardData();
      setData(result);
      setLastUpdate(new Date());
    } catch (err) {
      if (err instanceof ApiError) {
        setError(`Erreur ${err.status} — impossible de charger les données.`);
      } else {
        setError('Impossible de joindre le serveur. Vérifie ta connexion.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    charger();
    const interval = setInterval(() => charger(true), 2 * 60 * 1000);
    return () => clearInterval(interval);
  }, [charger]);

  const { stats, mouvements_recents, alertes_stock, top_articles } = data ?? {
    stats: null,
    mouvements_recents: [],
    alertes_stock: [],
    top_articles: [],
  };

  const paymentModes = stats
    ? [
        { label: 'Espèces',      value: stats.ventes_par_mode_paiement.especes,      colorClass: 'text-emerald-400' },
        { label: 'Carte',        value: stats.ventes_par_mode_paiement.carte,        colorClass: 'text-sky-400'     },
        { label: 'Mobile money', value: stats.ventes_par_mode_paiement.mobile_money, colorClass: 'text-amber-400'   },
        { label: 'Avoir',        value: stats.ventes_par_mode_paiement.avoir,        colorClass: 'text-violet-400'  },
      ]
    : [];

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 pb-8 overflow-y-auto h-screen">

      {/* ── En-tête ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Bonjour {userName} 
          </h1>
          <p className="text-blue-400/70 text-sm mt-1">
            Voici l'activité de ta boutique aujourd'hui
          </p>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          {lastUpdate && (
            <span className="text-blue-400/50 text-xs hidden sm:block">
              Mis à jour à {formatHeure(lastUpdate.toISOString())}
            </span>
          )}
          <button
            onClick={() => charger(true)}
            disabled={refreshing}
            className="
              flex items-center gap-2
              bg-[#0f2d56] hover:bg-[#1a4480]
              border border-[#1e4a80] hover:border-sky-500/40
              text-blue-400 hover:text-white
              text-xs font-medium
              rounded-xl px-4 py-2.5
              transition-all duration-200
              disabled:opacity-50 disabled:cursor-not-allowed
            "
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>
      </div>

      {/* ── Erreur ─────────────────────────────────────────────────────────── */}
      {error && (
        <div className="bg-red-500/10 border border-red-400/25 rounded-2xl px-5 py-4 flex items-center gap-3">
          <AlertTriangle className="w-4.5 h-4.5 text-red-400 flex-shrink-0" />
          <p className="text-red-300/90 flex-1 text-sm">{error}</p>
          <button
            onClick={() => charger()}
            className="text-red-400 hover:text-red-300 text-xs font-medium underline underline-offset-2 transition-colors"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* ── 4 Stat cards ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-6">
        <StatCard
          label="Ventes réalisées"
          value={stats ? String(stats.total_ventes) : '—'}
          trend="Ce MOIS"
          icon={<ShoppingBag className="w-4.5 h-4.5" />}
          variant="amber"
          loading={loading}
        />
        <StatCard
          label="Transactions"
          value={stats ? String(stats.nombre_transactions) : '—'}
          icon={<TrendingUp className="w-4.5 h-4.5" />}
          variant="blue"
          loading={loading}
        />
        <StatCard
          label="Panier moyen"
          value={stats ? formatXOF(stats.panier_moyen) : '—'}
          sub=" Franc CFA"
          trend="Par transaction"
          icon={<ShoppingCart className="w-4.5 h-4.5" />}
          variant="orange"
          loading={loading}
        />
        <StatCard
          label="CA aujourd'hui"
          value={stats ? formatXOF(stats.ca_ttc) : '—'}
          sub=" Franc CFA"
          trend="Chiffre d'affaires TTC"
          icon={<DollarSign className="w-4.5 h-4.5" />}
          variant="green"
          loading={loading}
        />
      </div>

      {/* ── Grille principale ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-6">
        
        {/* Colonne gauche (2/3) */}
        <div className="xl:col-span-2 space-y-5">

          {/* Répartition paiements */}
          <div className="bg-[#0a1930]/90 border border-[#1a3a60] rounded-2xl p-5 sm:p-6">
            <PanelHeader
              title="Répartition des paiements"
              icon={<BarChart2 className="w-4 h-4" />}
              iconVariant="blue"
            />
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-20 bg-[#1a4480]/20 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {paymentModes.map((mode) => (
                  <div
                    key={mode.label}
                    className="
                      bg-[#0f2d56]/70 hover:bg-[#1a3a6a]
                      border border-[#1a3a5044] hover:border-[#2a5a8844]
                      rounded-xl p-4 text-center
                      transition-all duration-200
                      cursor-default
                    "
                  >
                    <p className="text-[11px] text-blue-400/60 mb-2 font-medium">{mode.label}</p>
                    <p className={`text-2xl font-semibold ${mode.colorClass}`}>{mode.value}%</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mouvements de stock */}
          <div className="bg-[#0a1930]/90 border border-[#1a3a60] rounded-2xl p-6 sm:p-8">
            <PanelHeader
              title="Mouvements de stock récents"
              icon={<Activity className="w-4 h-4" />}
              iconVariant="blue"
              action={
                <button className="text-blue-400/60 hover:text-blue-300 text-xs font-medium transition-colors">
                  Voir tout →
                </button>
              }
            />

            <div className="space-y-2">
              {loading ? (
                [...Array(3)].map((_, i) => <SkeletonRow key={i} />)
              ) : mouvements_recents.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-blue-400/50 text-sm">Aucun mouvement récent</p>
                </div>
              ) : (
                mouvements_recents.slice(0, 6).map((m) => {
                  const cfg = MOUVEMENT_CONFIG[m.type] ?? MOUVEMENT_CONFIG.entree;
                  const Icon = cfg.icon;
                  const isNeg = m.type === 'sortie' || m.type === 'ajustement_negatif';
                  return (
                    <div
                      key={m.id}
                      className="
                        flex items-center justify-between
                        bg-[#0f2d56]/50 hover:bg-[#1a3a6055]
                        border border-[#1a3a5033] hover:border-[#2a5a8833]
                        rounded-xl px-4 py-3
                        transition-all duration-150
                        cursor-default
                      "
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${cfg.dotClass}`} />
                        <div className="min-w-0">
                          <p className="text-white/90 text-sm font-medium truncate">
                            {m.declinaison_info.article}
                            <span className="text-blue-300/50 hidden sm:inline">
                              {' '}— {m.declinaison_info.taille} / {m.declinaison_info.coloris}
                            </span>
                          </p>
                          <p className="text-blue-400/50 text-[11px] font-mono mt-0.5">
                            {m.declinaison_info.code_barres}
                          </p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0 ml-3">
                        <div className="flex items-center justify-end gap-1">
                          <Icon className={`w-3.5 h-3.5 ${cfg.colorClass}`} />
                          <p className={`text-base font-semibold ${cfg.colorClass}`}>
                            {isNeg ? '-' : '+'}{m.quantite}
                          </p>
                        </div>
                        <p className="text-blue-400/40 text-[11px] mt-0.5">{formatHeure(m.date_heure)}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Colonne droite (1/3) */}
        <div className="space-y-5">

          {/* Alertes stock */}
          <div className="bg-[#0a1930]/90 border border-[#1a3a60] rounded-2xl p-6 sm:p-8">
            <PanelHeader
              title="Alertes stock"
              icon={<AlertTriangle className="w-4 h-4" />}
              iconVariant="orange"
              badge={loading ? undefined : alertes_stock.length}
            />

            {loading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-14 bg-[#1a4480]/20 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : alertes_stock.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center gap-3">
                <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                </div>
                <p className="text-emerald-400 text-sm font-medium">Aucune alerte stock</p>
              </div>
            ) : (
              <div className="space-y-2">
                {alertes_stock.slice(0, 5).map((a) => (
                  <div
                    key={a.id}
                    className="
                      bg-orange-500/5 hover:bg-orange-500/10
                      border border-orange-400/20
                      rounded-xl p-3.5
                      transition-colors duration-150
                      cursor-default
                    "
                  >
                    <p className="text-white/85 text-sm font-medium truncate mb-2.5">{a.article}</p>
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-1 bg-[#1a3a60] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-orange-400 to-amber-400 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(100, (a.stock_actuel / Math.max(a.stock_minimum, 1)) * 100)}%` }}
                        />
                      </div>
                      <span className="text-orange-400 text-[11px] font-semibold whitespace-nowrap">
                        {a.stock_actuel}/{a.stock_minimum}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top articles */}
          <div className="bg-[#0a1930]/90 border border-[#1a3a60] rounded-2xl p-6 sm:p-8">
            <PanelHeader
              title="Top articles du jour"
              icon={<BarChart2 className="w-4 h-4" />}
              iconVariant="blue"
            />

            {loading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-11 bg-[#1a4480]/20 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : top_articles.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-blue-400/50 text-sm">Aucune vente aujourd'hui</p>
              </div>
            ) : (
              <div className="space-y-4">
                {top_articles.map((art, idx) => (
                  <div key={art.id} className="flex items-center gap-3">
                    <span className="text-blue-400/30 text-sm font-semibold w-5 flex-shrink-0 text-right">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-white/85 text-sm font-medium truncate">{art.designation}</p>
                      <p className="text-blue-400/50 text-[11px] mt-0.5">{art.quantite_vendue} vendus</p>
                    </div>
                    <span className="text-emerald-400 font-semibold text-xs flex-shrink-0">
                      {formatXOF(art.ca)}&nbsp;Franc CFA
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Résumé comptable */}
          {stats && (
            <div className="bg-[#0a1930]/90 border border-[#1a3a60] rounded-2xl p-6 sm:p-8">
              <PanelHeader
                title="Résumé comptable"
                icon={<Package className="w-4 h-4" />}
                iconVariant="green"
              />
              <div className="space-y-0">
                <div className="flex justify-between items-center py-3 border-b border-[#1a3a5044]">
                  <span className="text-blue-300/70 text-sm">CA HT</span>
                  <span className="text-white/85 text-sm font-semibold">{formatXOF(stats.ca_ht)}&nbsp;Franc CFA</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-[#1a3a5044]">
                  <span className="text-blue-300/70 text-sm">CA TTC</span>
                  <span className="text-emerald-400 text-sm font-semibold">{formatXOF(stats.ca_ttc)}&nbsp;Franc CFA</span>
                </div>
                <div className="flex justify-between items-center py-3">
                  <span className="text-blue-300/70 text-sm">TVA collectée</span>
                  <span className="text-white/85 text-sm font-semibold">{formatXOF(stats.ca_ttc - stats.ca_ht)}&nbsp;Franc CFA</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}