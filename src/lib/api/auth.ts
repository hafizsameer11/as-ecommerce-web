import { apiRequest, saveTokens } from "./client";

export type CustomerPreferences = {
  language?: string;
  currency?: string;
  privacy?: { analytics?: boolean; personalization?: boolean; marketingCookies?: boolean };
};

export type CustomerDto = {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  phone?: string | null;
  phoneCountry?: string | null;
  dateOfBirth?: string | null;
  gender?: "male" | "female" | "prefer_not_to_say" | null;
  avatarUrl?: string | null;
  tier?: string;
  status?: string;
  marketingOptIn?: boolean;
  hasOnboarded?: boolean;
  preferences?: CustomerPreferences;
  referralCode?: string | null;
  twoFactorEnabled?: boolean;
  createdAt?: string;
};

export type AuthSessionResponse = {
  accessToken?: string;
  refreshToken?: string;
  customer?: CustomerDto;
  twoFactorRequired?: boolean;
  challenge?: string;
  verificationRequired?: boolean;
  email?: string;
};

export type PublicSettings = Record<string, unknown>;

export type ApiSession = {
  id: string;
  device: string;
  location: string;
  lastActiveAt: string;
  current: boolean;
  createdAt: string;
};

function persistSessionTokens(res: { accessToken?: string; refreshToken?: string }) {
  if (res.accessToken && res.refreshToken) {
    saveTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
  }
}

/** Older APIs still issue a session before email OTP. Never keep that session. */
export function sessionNeedsEmailVerification(res: AuthSessionResponse) {
  return !!res.verificationRequired || res.customer?.emailVerified === false;
}

export const storeAuthApi = {
  login: async (email: string, password: string) => {
    const res = await apiRequest<AuthSessionResponse>("/store/auth/login", {
      method: "POST",
      body: { email, password },
      skipAuth: true,
    });
    if (!res.twoFactorRequired && !sessionNeedsEmailVerification(res)) persistSessionTokens(res);
    return res;
  },

  login2fa: async (challenge: string, code: string) => {
    const res = await apiRequest<AuthSessionResponse>("/store/auth/login/2fa", {
      method: "POST",
      body: { challenge, code },
      skipAuth: true,
    });
    persistSessionTokens(res);
    return res;
  },

  register: async (data: { name: string; email: string; phone?: string; password: string; referralCode?: string }) => {
    const res = await apiRequest<AuthSessionResponse>("/store/auth/register", {
      method: "POST",
      body: {
        name: data.name,
        email: data.email,
        phone: data.phone || undefined,
        password: data.password,
        referralCode: data.referralCode || undefined,
      },
      skipAuth: true,
    });
    if (res.accessToken || res.refreshToken) {
      try {
        await apiRequest("/store/auth/logout", { method: "POST", skipAuth: true });
      } catch {
        saveTokens(null);
      }
    }
    return res;
  },

  logout: async () => {
    try {
      return await apiRequest<{ signedOut: boolean }>("/store/auth/logout", { method: "POST" });
    } finally {
      saveTokens(null);
    }
  },

  refresh: async () => {
    const res = await apiRequest<{ accessToken: string; refreshToken: string }>("/store/auth/refresh", {
      method: "POST",
      body: {},
      skipAuth: true,
    });
    persistSessionTokens(res);
    return res;
  },

  forgotPassword: (email: string) =>
    apiRequest<{ sent: boolean; resetMethod?: "otp" | "link" }>("/store/auth/password/forgot", {
      method: "POST",
      body: { email },
      skipAuth: true,
    }),

  resetPassword: (token: string, password: string) =>
    apiRequest<{ reset: boolean }>("/store/auth/password/reset", {
      method: "POST",
      body: { token, password },
      skipAuth: true,
    }),

  requestOtp: (target: string, purpose: "login" | "verify_email" | "verify_phone" | "reset_password" = "verify_email") =>
    apiRequest<{ sent: boolean }>("/store/auth/otp/request", {
      method: "POST",
      body: { target, purpose },
      skipAuth: true,
    }),

  verifyOtp: async (target: string, code: string, purpose: "login" | "verify_email" | "verify_phone" | "reset_password" = "verify_email") => {
    const res = await apiRequest<AuthSessionResponse | { verified: boolean; resetToken?: string }>("/store/auth/otp/verify", {
      method: "POST",
      body: { target, purpose, code },
      skipAuth: true,
    });
    if ("accessToken" in res) persistSessionTokens(res);
    return res;
  },

  me: () => apiRequest<CustomerDto>("/store/me"),

  updateProfile: (body: {
    firstName?: string;
    lastName?: string;
    phone?: string | null;
    phoneCountry?: string | null;
    dateOfBirth?: string | null;
    gender?: "male" | "female" | "prefer_not_to_say" | null;
    marketingOptIn?: boolean;
  }) => apiRequest<CustomerDto>("/store/me", { method: "PATCH", body }),

  uploadAvatar: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return apiRequest<CustomerDto>("/store/me/avatar", { method: "POST", rawBody: fd });
  },

  changePassword: (body: { currentPassword: string; newPassword: string; confirmPassword?: string }) =>
    apiRequest("/store/me/password", { method: "POST", body }),

  updatePreferences: (body: CustomerPreferences) =>
    apiRequest<CustomerDto>("/store/me/preferences", { method: "PATCH", body }),

  setup2fa: () =>
    apiRequest<{ secret: string; otpauthUrl: string }>("/store/me/2fa/setup", { method: "POST" }),

  enable2fa: (code: string) =>
    apiRequest<{ enabled: boolean; recoveryCodes: string[] }>("/store/me/2fa/enable", {
      method: "POST",
      body: { code },
    }),

  disable2fa: (code: string) =>
    apiRequest<{ enabled: boolean }>("/store/me/2fa/disable", { method: "POST", body: { code } }),

  sessions: () => apiRequest<ApiSession[]>("/store/me/sessions"),

  revokeSession: (id: string) =>
    apiRequest(`/store/me/sessions/${encodeURIComponent(id)}`, { method: "DELETE" }),

  revokeOtherSessions: () => apiRequest("/store/me/sessions/revoke-others", { method: "POST" }),

  deleteAccount: (body: { confirm: "DELETE"; password?: string }) =>
    apiRequest("/store/me", { method: "DELETE", body }),

  completeOnboarding: () =>
    apiRequest<{ hasOnboarded: boolean }>("/store/me/onboarding/complete", { method: "POST" }),
};

export const storeSettingsApi = {
  public: () => apiRequest<PublicSettings>("/store/settings/public"),
};
