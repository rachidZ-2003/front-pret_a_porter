"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "../src/api/authApi";
import type { AuthLoginPayload, AuthLoginResponse } from "../src/types/auth";

// ─── Icônes SVG inline ────────────────────────────────────────────────────────
const IconStore = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l1-5h16l1 5"/><path d="M3 9h18v11a1 1 0 01-1 1H4a1 1 0 01-1-1V9z"/>
    <path d="M9 21V12h6v9"/>
  </svg>
);
const IconUser = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
  </svg>
);
const IconLock = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
  </svg>
);
const IconEye = ({ off }: { off?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {off ? (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/>
        <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
      </>
    ) : (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </>
    )}
  </svg>
);
const IconShield = () => (
  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);
const IconTrendUp = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/>
    <polyline points="17 6 23 6 23 12"/>
  </svg>
);
const IconPackage = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/>
    <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
    <line x1="12" y1="22.08" x2="12" y2="12"/>
  </svg>
);
const IconUsers = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 00-3-3.87"/>
    <path d="M16 3.13a4 4 0 010 7.75"/>
  </svg>
);

// ─── Composant principal ──────────────────────────────────────────────────────
export default function HomePage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"accueil" | "connexion">("accueil");
  const [loginStep, setLoginStep] = useState<"credentials" | "otp">("credentials");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tempToken, setTempToken] = useState<string>("");

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };
  // Fonction pour déterminer la redirection selon le libellé du rôle
  const getRedirectPath = (roleLibelle?: string): string => {
    if (!roleLibelle) return "/vendeur/dashboard";

    const libelle = roleLibelle.toLowerCase();
    if (libelle.includes("admin") || libelle.includes("administrateur")) {
      return "/admin/dashboard";
    }
    return "/vendeur/dashboard";
  };

  // ─── handleLoginSubmit (CORRIGÉ) ───────────────────────────────────────────
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const payload: AuthLoginPayload = { email, mot_de_passe: password };
      const data: AuthLoginResponse = await authApi.login(payload);

      if (data.etape === "2fa_requis") {
        setTempToken(data.token_temporaire || "");
        setLoginStep("otp");
      } 
      else if (data.access && data.refresh) {
        // Stockage correct des tokens et du rôle
        localStorage.setItem("access_token", data.access);
        localStorage.setItem("refresh_token", data.refresh);
        localStorage.setItem("role", data.user?.role?.libelle ?? "Vendeur");

        router.push("/securite/2fa");
      }
    } catch (err: any) {
      setError(err.message || "Email ou mot de passe incorrect.");
    } finally {
      setIsLoading(false);
    }
  };

  // ─── handleOtpSubmit (CORRIGÉ) ─────────────────────────────────────────────
  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const data = await authApi.verify2FA({
        token_temporaire: tempToken,
        code: otp.join(""),
      });

      localStorage.setItem("access_token", data.access);
      localStorage.setItem("refresh_token", data.refresh);
      localStorage.setItem("role", data.user?.role?.libelle ?? "Vendeur");

      const redirectPath = getRedirectPath(data.user?.role?.libelle);
      router.push(redirectPath);
    } catch (err: any) {
  console.error("Erreur complète OTP:", err);

  let errorMessage = "Code OTP invalide ou expiré.";
  const responseData = err?.response?.data;

  if (responseData?.non_field_errors && Array.isArray(responseData.non_field_errors)) {
    // ✅ Message Django REST Framework standard
    errorMessage = responseData.non_field_errors[0];
  } else if (responseData?.detail) {
    // ✅ Erreurs Django sous forme { detail: "..." }
    errorMessage = responseData.detail;
  } else if (typeof responseData === "string") {
    // ✅ Backend renvoie une string directe
    errorMessage = responseData;
  } else if (err?.message && err.message !== "Request failed with status code 400") {
    // ✅ Erreur JS générique
    errorMessage = err.message;
  }

  setError(errorMessage); // ← setError reçoit toujours une string propre
} finally {
      setIsLoading(false);
    }
  };
  return (
    <>
      <div className="page ">
        <div className="bg-image" />
        <div className="bg-ov" />
        <div className="bg-grid" />

        <div className="  acceuil">
          {/* Navbar */}
          <nav className="navbar">
            <a href="#" className="brand">
              <div className="brand-icon"><IconStore /></div>
              Vendix<span className="brand-dot">.</span>
            </a>

            <div className="tabs">
              <button
                className={`tab-btn${activeTab === "accueil" ? " active" : ""}`}
                onClick={() => setActiveTab("accueil")}
              >
                Accueil
              </button>
              <button
                className={`tab-btn${activeTab === "connexion" ? " active" : ""}`}
                onClick={() => {
                  setActiveTab("connexion");
                  setLoginStep("credentials");
                  setError(null);
                }}
              >
                Connexion
              </button>
            </div>
          </nav>

          {/* Main Content */}
          <main className="main">
            {/* ACCUEIL */}
            {activeTab === "accueil" && (
              <div className="home-panel">
                <p className="home-eyebrow">Système de gestion de boutique</p>
                <h1 className="home-title">
                  Gérez votre boutique<br />
                  avec <span>précision</span>
                </h1>
                <p className="home-desc">
                  Catalogue, stocks, caisse, clients et fournisseurs réunis dans
                  une plateforme fluide. Conçue pour vous aidez dans vos taches quotidients.
                </p>
                <button className="home-cta" onClick={() => setActiveTab("connexion")}>
                  Accéder à l'application
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                </button>

                <div className="features">
                  <div className="feature-card">
                    <div className="feature-icon"><IconTrendUp /></div>
                    <div className="feature-title">Ventes en temps réel</div>
                    <div className="feature-desc">Caisse POS intuitive avec scan code-barres, modes de paiement multiples et tickets imprimables.</div>
                  </div>
                  <div className="feature-card">
                    <div className="feature-icon"><IconPackage /></div>
                    <div className="feature-title">Gestion des stocks</div>
                    <div className="feature-desc">Inventaires, alertes de rupture, mouvements tracés et commandes fournisseurs intégrées.</div>
                  </div>
                  <div className="feature-card">
                    <div className="feature-icon"><IconUsers /></div>
                    <div className="feature-title">Multi-utilisateurs</div>
                    <div className="feature-desc">Rôles et permissions granulaires, double authentification et journal d'audit complet.</div>
                  </div>
                </div>
              </div>
            )}

            {/* CONNEXION */}
            {activeTab === "connexion" && (
              <div className="login-panel">
                <div className="login-card">
                  {loginStep === "credentials" && (
                    <>
                      <div className="login-header">
                        <div className="login-shield-wrap"><IconShield /></div>
                        <div className="login-title">Bon retour</div>
                        <div className="login-sub">Connectez-vous à votre espace</div>
                      </div>

                      <form className="form" onSubmit={handleLoginSubmit}>
                        <div className="field">
                          <label>Adresse e-mail</label>
                          <div className="input-wrap">
                            <span className="input-icon"><IconUser /></span>
                            <input
                              type="email"
                              placeholder="vous@exemple.com"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              required
                            />
                          </div>
                        </div>

                        <div className="field">
                          <label>Mot de passe</label>
                          <div className="input-wrap">
                            <span className="input-icon"><IconLock /></span>
                            <input
                              type={showPassword ? "text" : "password"}
                              placeholder="••••••••"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              required
                              style={{ paddingRight: "44px" }}
                            />
                            <button
                              type="button"
                              className="eye-btn"
                              onClick={() => setShowPassword((p) => !p)}
                            >
                              <IconEye off={showPassword} />
                            </button>
                          </div>
                        </div>

                        <button type="submit" className="submit-btn" disabled={isLoading}>
                          {isLoading ? (
                            <>Vérification…</>
                          ) : (
                            "Se connecter"
                          )}
                        </button>

                        {error && <p className="text-red-400 text-sm mt-4 text-center">{error}</p>}
                      </form>
                    </>
                  )}

                  {loginStep === "otp" && (
                    <>
                      <div className="otp-header">
                        <div className="otp-badge">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                          </svg>
                          Vérification 2FA
                        </div>
                        <div className="otp-title">Code d'authentification</div>
                        <div className="otp-sub">
                          Entrez le code à 6 chiffres<br />de votre application d'authentification
                        </div>
                      </div>

                      <form onSubmit={handleOtpSubmit}>
                        <div className="otp-grid">
                          {otp.map((digit, i) => (
                            <input
                              key={i}
                              id={`otp-${i}`}
                              type="text"
                              inputMode="numeric"
                              maxLength={1}
                              value={digit}
                              onChange={(e) => handleOtpChange(i, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Backspace" && !otp[i] && i > 0) {
                                  document.getElementById(`otp-${i - 1}`)?.focus();
                                }
                              }}
                              className={`otp-input${digit ? " filled" : ""}`}
                              autoFocus={i === 0}
                            />
                          ))}
                        </div>

                        <button
                          type="submit"
                          className="submit-btn"
                          disabled={isLoading || otp.some((d) => !d)}
                        >
                          {isLoading ? <>Vérification…</> : "Confirmer"}
                        </button>
                      </form>

                      {error && <p className="text-red-400 text-sm mt-4 text-center">{error}</p>}

                      <button
                        className="back-link"
                        onClick={() => {
                          setLoginStep("credentials");
                          setError(null);
                        }}
                      >
                         Retour à la connexion
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </main>

          <footer className="footer">
            
            © {new Date().getFullYear()} Vendix — Système de gestion de boutique <br />
            @Tous droits reservés
          </footer>
        </div>
      </div>
    </>
  );
}