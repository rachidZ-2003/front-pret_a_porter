'use client';
import { ReactNode, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, Package, Tags, Tag, ShoppingCart,
  FileText, Truck, Download, Settings, User, QrCode,
  LogOut, Menu, X,
  Users,
} from 'lucide-react';

const menuItems = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Gestion de Produits', href: '/admin/produits', icon: Package },
  { name: 'Gestion de Catégories', href: '/admin/categories', icon: Tags },
  { name: 'Gestion de Marques', href: '/admin/marques', icon: Tag },
  { name: 'Gestion de Ventes', href: '/admin/ventes', icon: ShoppingCart },
  { name: 'Exportation des données', href: '/admin/exports', icon: Download },
  { name: 'Ajouter un Utilisateur', href: '/admin/utilisateurs', icon: Users },
  { name: 'AUtre Utilisateur', href: '/admin/externes', icon: Users },
  { name: 'Génération QR Code', href: '/admin/qr-code', icon: QrCode },
  { name: 'Profil', href: '/admin/profil', icon: User },
  { name: 'Paramètres Magasin', href: '/admin/parametres', icon: Settings },
];

const SIDEBAR_W = 288;

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const userName =
    typeof window !== 'undefined'
      ? (() => {
          try {
            return JSON.parse(localStorage.getItem('user') ?? '{}').prenom ?? 'Admin';
          } catch {
            return 'Admin';
          }
        })()
      : 'Admin';

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    router.push('/');
  };

  return (
    <div className="min-h-screen">
   <div className="bg-image" />
      <div className="bg-ov" />
      <div className="bg-grid" />
      <div className="layout ">
      {/* Bouton mobile */}
      <button
        onClick={() => setOpen(v => !v)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-[#0f2d56] border border-[#1a4480] rounded-xl text-white"
      >
        {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 bg-black/70 z-40 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
              style={{ width: SIDEBAR_W }}
                  className={[
            // MOBILE
            'fixed inset-y-0 left-0 z-40 lg:static',

            // STYLE
            'flex flex-col bg-[#0a1930] border-r border-[#1a4480]/60 transition-transform duration-300',

            // TOGGLE MOBILE
            open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          ].join(' ')}
      >
        {/* Logo */}
        <div className="px-5 py-5 border-b border-[#1a4480]/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl flex items-center justify-center">
              <span className="text-white text-xl font-bold">V</span>
            </div>
            <div>
              <p className="text-white text-xl font-bold">Vendix</p>
              <p className="text-blue-400 text-xs">Administration</p>
            </div>
          </div>
        </div>

        {/* MENU (sans flex-1 ❌) */}
        <nav className="px-3 py-4 overflow-y-auto max-h-screen">
          <ul className="space-y-2">
            {menuItems.map(item => {
              const active =
                pathname === item.href ||
                pathname.startsWith(item.href + '/');

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={[
                      'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all',
                      'border border-transparent',
                      active
                        ? 'bg-blue-600 text-white shadow-md border-blue-500'
                        : 'text-gray-400 hover:bg-[#1a4480]/40 hover:text-white',
                    ].join(' ')}
                                      >
                    <item.icon className="w-7 h-12" />
                    <span>{item.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* SPACER 🔥 (clé du fix) */}
        <div className="flex" />

        {/* LOGOUT */}
        <div className="px-4 py-5 border-t border-[#1a4480]/50">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all cursor-pointer"
          >
            <LogOut className="w-6 h-10 " />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <div className="flex-1 flex flex-col">

        {/* HEADER */}
        <header className="sticky top-0 z-30 bg-[#0a1930]/90 backdrop-blur-md border-b border-[#1a4480]/60">
          <div className="flex items-center justify-between lg:justify-end px-4 sm:px-6 py-3">
            <div className="w-8 lg:hidden" />
            <div className="flex items-center gap-3">
              <div className="hidden sm:block text-right">
                <p className="text-white text-sm font-semibold">{userName}</p>
                <p className="text-blue-400 text-xs">Administrateur</p>
              </div>
              <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-blue-700 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-bold">
                  {userName.charAt(0).toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* CONTENT */}
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
    </div>
  );
}