const KEY = "asl-referral-code";

export function saveReferralCode(code: string) {
  const next = code.trim().toUpperCase();
  if (!next || typeof sessionStorage === "undefined") return;
  sessionStorage.setItem(KEY, next);
}

export function readReferralCode() {
  if (typeof sessionStorage === "undefined") return undefined;
  const v = sessionStorage.getItem(KEY)?.trim();
  return v || undefined;
}

export function storefrontReferralLink(code: string, apiLink?: string) {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://asl-original.hmstech.org";
  if (!code) return apiLink ?? "";
  return `${origin.replace(/\/$/, "")}/r/${encodeURIComponent(code)}`;
}
