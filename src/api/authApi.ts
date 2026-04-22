// src/api/authApi.ts
import { apiClient } from "./apiClient";
import type {
  AuthLoginPayload,
  AuthLoginResponse,
  Verify2FAResponse,
  Activer2FAResponse,
  Confirmer2FAResponse,
} from "../types/auth";

export const authApi = {
  login: (payload: AuthLoginPayload) =>
    apiClient.post<AuthLoginResponse>("/auth/login/", payload, { public: true }),

  verify2FA: (payload: { token_temporaire: string; code: string }) =>
    apiClient.post<Verify2FAResponse>("/auth/verify-2fa/", payload, { public: true }),

  activer2FA: () =>
    apiClient.post<Activer2FAResponse>("/auth/2fa/activer/"),

  confirmer2FA: (code: string) =>
    apiClient.post<Confirmer2FAResponse>("/auth/2fa/confirmer/", { code }),
  
};