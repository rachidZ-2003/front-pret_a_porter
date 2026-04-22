"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "../../../src/api/authApi";

// ─── Icônes ───────────────────────────────────────────────────────────────────
const IconShield = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

const IconShieldCheck = () => (
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <polyline points="9 12 11 14 15 10" />
  </svg>
);

const IconCheck = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

// ─── Types ────────────────────────────────────────────────────────────────────
type Step = "proposition" | "qrcode" | "confirmation" | "succes";

// ─── Composant principal ──────────────────────────────────────────────────────
export default function Activer2FA() {
  const router = useRouter();

  const [step, setStep] = useState<Step>("proposition");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [role, setRole] = useState<"admin" | "vendeur" | null>(null);

  // Chargement du rôle (clé "role" maintenant correctement remplie)
  useEffect(() => {
    const storedRole = localStorage.getItem("role");

    if (storedRole) {
      const normalized = storedRole.toLowerCase();
      if (normalized.includes("admin") || normalized.includes("administrateur")) {
        setRole("admin");
      } else {
        setRole("vendeur");
      }
    } else {
      setRole("vendeur");
    }
  }, []);

  // ─── Handlers ───────────────────────────────────────────────────────────────
  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otp];
    next[index] = value.slice(-1);
    setOtp(next);
    if (value && index < 5) document.getElementById(`otp2fa-${index + 1}`)?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      document.getElementById(`otp2fa-${index - 1}`)?.focus();
    }
  };

  const handleActivate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await authApi.activer2FA();
      setSecret(data.secret);
      setQrCodeDataUrl(data.qr_code_data_url);
      setStep("qrcode");
    } catch (err: any) {
      console.error("Erreur activation 2FA:", err);
      if (err?.response?.status === 401 || err?.message?.includes("Authentication credentials were not provided")) {
        setError("Vous devez être connecté pour activer la double authentification. Veuillez vous reconnecter.");
        setTimeout(() => router.push("/"), 3000);
      } else {
        setError(err.message || "Une erreur est survenue lors de l'activation du 2FA.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      await authApi.confirmer2FA(otp.join(""));
      setStep("succes");
    } catch (err: any) {
      setError(err.message || "Code invalide. Vérifiez votre application.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinish = () => {
    if (!role) return;
    const redirectPath = role === "admin" ? "/admin/dashboard" : "/vendeur/dashboard";
    router.push(redirectPath);
  };

  const STEPS: { key: Step; label: string }[] = [
    { key: "proposition", label: "Présentation" },
    { key: "qrcode", label: "QR Code" },
    { key: "confirmation", label: "Vérification" },
    { key: "succes", label: "Terminé" },
  ];

  const stepIndex = STEPS.findIndex((s) => s.key === step);

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="page">
       <div className="bg-image" />
      <div className="bg-ov" />
      <div className="bg-grid" />
      <div className="acceuil">
        {/* Topbar */}
        <header className="topbar">
          <div className="brand">
            <div className="brand-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l1-5h16l1 5" />
                <path d="M3 9h18v11a1 1 0 01-1 1H4a1 1 0 01-1-1V9z" />
                <path d="M9 21V12h6v9" />
              </svg>
            </div>
            Vendix<span style={{ color: "#f0a500" }}>.</span>
          </div>
        </header>

        {/* Stepper */}
        {step !== "succes" && (
          <div className="stepper-wrap">
            {STEPS.filter((s) => s.key !== "succes").map((s, i) => (
              <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 13, fontWeight: 600,
                  background: i <= stepIndex ? "#f0a500" : "rgba(255,255,255,0.1)",
                  color: i <= stepIndex ? "#000" : "rgba(255,255,255,0.5)",
                  border: i === stepIndex ? "2px solid #f0a500" : "2px solid transparent",
                  transition: "all 0.3s",
                }}>
                  {i < stepIndex ? <IconCheck size={14} /> : i + 1}
                </div>
                <span style={{
                  fontSize: 13,
                  color: i <= stepIndex ? "#fff" : "rgba(255,255,255,0.4)",
                  fontWeight: i === stepIndex ? 600 : 400,
                }}>
                  {s.label}
                </span>
                {i < STEPS.filter((s) => s.key !== "succes").length - 1 && (
                  <div style={{
                    width: 40, height: 1,
                    background: i < stepIndex ? "#f0a500" : "rgba(255,255,255,0.15)",
                    margin: "0 4px",
                  }} />
                )}
              </div>
            ))}
          </div>
        )}

        <main className="main">
          {/* ÉTAPE 1 : Proposition */}
          {step === "proposition" && (
            <div className="login-card" style={{ maxWidth: 480 }}>
              <div style={{ textAlign: "center", marginBottom: 24 }}>
                <div style={{
                  width: 64, height: 64, borderRadius: "50%",
                  background: "rgba(240,165,0,0.15)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  margin: "0 auto 16px",
                  color: "#f0a500",
                }}>
                  <IconShield size={32} />
                </div>
                <h2 style={{ fontSize: 22, fontWeight: 700, color: "#fff", margin: "0 0 8px" }}>
                  Activer la double authentification
                </h2>
                <p style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", lineHeight: 1.6, margin: 0 }}>
                  Renforcez la sécurité de votre compte en activant la double authentification.
                  À chaque connexion, un code temporaire vous sera demandé
                  en plus de votre mot de passe.
                </p>
              </div>
              <div style={{
                background: "rgba(240,165,0,0.08)",
                border: "1px solid rgba(240,165,0,0.2)",
                borderRadius: 12, padding: "14px 16px", marginBottom: 24,
              }}>
                {[
                  "Protège votre compte même si votre mot de passe est compromis",
                  "Code unique valable 30 secondes",
                  "Compatible avec Google Authenticator",
                ].map((txt) => (
                  <div key={txt} style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 8 }}>
                    <span style={{ color: "#f0a500", marginTop: 2, flexShrink: 0 }}>
                      <IconCheck size={14} />
                    </span>
                    <span style={{ fontSize: 13, color: "rgba(255,255,255,0.85)", lineHeight: 1.5 }}>{txt}</span>
                  </div>
                ))}
              </div>
              {error && (
                <p style={{ color: "#f87171", fontSize: 13, textAlign: "center", marginBottom: 16 }}>{error}</p>
              )}
              <button className="submit-btn" onClick={handleActivate} disabled={isLoading}>
                {isLoading ? "Initialisation…" : "Commencer l'activation"}
              </button>
              <button
                onClick={handleFinish}
                style={{
                  width: "100%", marginTop: 10, padding: "10px",
                  background: "transparent", border: "1px solid rgba(255,255,255,0.15)",
                  borderRadius: 10, color: "rgba(255,255,255,0.6)",
                  fontSize: 14, cursor: "pointer",
                }}
              >
                Annuler
              </button>
            </div>
          )}

          {/* ÉTAPE 2 : QR Code */}
          {step === "qrcode" && (
            <div className="login-card" style={{ maxWidth: 480 }}>
              <div style={{ textAlign: "center", marginBottom: 20 }}>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: "#fff", margin: "0 0 8px" }}>
                  Scannez le QR Code
                </h2>
                <p style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", margin: 0, lineHeight: 1.6 }}>
                  Ouvrez votre application d'authentification et scannez ce code.
                </p>
              </div>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
                <div style={{ background: "#fff", borderRadius: 12, padding: 12, display: "inline-flex" }}>
                  {qrCodeDataUrl ? (
                    <img src={qrCodeDataUrl} alt="QR Code 2FA" style={{ width: 180, height: 180 }} />
                  ) : (
                    <div style={{ width: 180, height: 180, display: "flex", alignItems: "center", justifyContent: "center", color: "#999", fontSize: 13 }}>
                      Chargement…
                    </div>
                  )}
                </div>
              </div>
              <div style={{ marginBottom: 24 }}>
                <p style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", marginBottom: 6, textAlign: "center" }}>
                  Ou entrez cette clé manuellement
                </p>
                <div style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 8, padding: "10px 14px",
                  fontFamily: "monospace", fontSize: 15,
                  color: "#fff", letterSpacing: "0.15em",
                  textAlign: "center", wordBreak: "break-all",
                }}>
                  {secret}
                </div>
              </div>
              <button className="submit-btn" onClick={() => setStep("confirmation")}>
                J'ai scanné le QR code 
              </button>
              <button
                onClick={() => setStep("proposition")}
                style={{
                  width: "100%", marginTop: 10, padding: "10px",
                  background: "transparent", border: "1px solid rgba(255,255,255,0.15)",
                  borderRadius: 10, color: "rgba(255,255,255,0.6)",
                  fontSize: 14, cursor: "pointer",
                }}
              >
                ← Retour
              </button>
            </div>
          )}

          {/* ÉTAPE 3 : Confirmation OTP */}
          {step === "confirmation" && (
            <div className="login-card" style={{ maxWidth: 420 }}>
              <div style={{ textAlign: "center", marginBottom: 24 }}>
                <div style={{
                  width: 64, height: 64, borderRadius: "50%",
                  background: "rgba(240,165,0,0.15)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  margin: "0 auto 16px", color: "#f0a500",
                }}>
                  <IconShield size={32} />
                </div>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: "#fff", margin: "0 0 8px" }}>
                  Vérification du code
                </h2>
                <p style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", margin: 0, lineHeight: 1.6 }}>
                  Entrez le code à 6 chiffres affiché dans votre application d'authentification.
                </p>
              </div>
              <form onSubmit={handleConfirm}>
                <div className="otp-grid" style={{ marginBottom: 20 }}>
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      id={`otp2fa-${i}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      className={`otp-input${digit ? " filled" : ""}`}
                      autoFocus={i === 0}
                    />
                  ))}
                </div>
                {error && (
                  <p style={{ color: "#f87171", fontSize: 13, textAlign: "center", marginBottom: 16 }}>{error}</p>
                )}
                <button
                  type="submit"
                  className="submit-btn"
                  disabled={isLoading || otp.some((d) => !d)}
                >
                  {isLoading ? "Vérification…" : "Confirmer"}
                </button>
              </form>
              <button
                onClick={() => { setStep("qrcode"); setError(null); setOtp(["", "", "", "", "", ""]); }}
                style={{
                  width: "100%", marginTop: 10, padding: "10px",
                  background: "transparent", border: "1px solid rgba(255,255,255,0.15)",
                  borderRadius: 10, color: "rgba(255,255,255,0.6)",
                  fontSize: 14, cursor: "pointer",
                }}
              >
                Retour
              </button>
            </div>
          )}

          {/* ── ÉTAPE 4 : Succès (version simplifiée) ── */}
          {step === "succes" && (
            <div className="login-card" style={{ maxWidth: 480 }}>
              <div style={{ textAlign: "center", marginBottom: 24 }}>
                <div style={{
                  width: 64, height: 64, borderRadius: "50%",
                  background: "rgba(34,197,94,0.15)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  margin: "0 auto 16px", color: "#22c55e",
                }}>
                  <IconShieldCheck />
                </div>
                <h2 style={{ fontSize: 22, fontWeight: 700, color: "#fff", margin: "0 0 8px" }}>
                  2FA activé avec succès !
                </h2>
                <p style={{ fontSize: 14, color: "rgba(255,255,255,0.7)", margin: 0, lineHeight: 1.6 }}>
                  Votre compte est maintenant protégé par la double authentification.
                </p>
              </div>

              {/* Bouton Terminer */}
              <button
                className="submit-btn"
                disabled={!role}
                onClick={handleFinish}
                style={{ opacity: role ? 1 : 0.4 }}
              >
                Terminer
              </button>
            </div>
          )}
        </main>
        <footer className="footer">
            © {new Date().getFullYear()} Vendix — Système de gestion de boutique <br />
            @Tous droits reservés
            </footer>
      </div>
    </div>
  );
}