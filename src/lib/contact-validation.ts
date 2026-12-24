const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const KNOWN_TLDS = new Set([
  "com", "net", "org", "edu", "gov", "info", "biz", "app", "dev", "io", "co", "ng",
  "shop", "store", "online", "me", "uk", "us", "za", "ke", "gh", "ai",
]);

export function isValidEmail(raw: string) {
  const email = raw.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return false;
  const tld = email.split(".").pop() ?? "";
  return tld.length === 2 || KNOWN_TLDS.has(tld);
}

/** Nigerian mobile: 080… / 80… / 23480… with operator prefix 7–9. */
export function isValidNgPhone(raw: string) {
  const d = raw.replace(/\D/g, "");
  if (/^234[789]\d{9}$/.test(d)) return true;
  if (/^0[789]\d{9}$/.test(d)) return true;
  if (/^[789]\d{9}$/.test(d)) return true;
  return false;
}

export function cartLineBlocked(issue?: string | null) {
  return issue === "sold_out" || issue === "unavailable";
}

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function friendlyUploadError(err: unknown, fallback = "Could not upload that file. Please try a PNG or JPG under 10 MB.") {
  const message = err instanceof Error ? err.message : "";
  if (!message) return fallback;
  if (/FormDataPart|Unsupported FormData|Network request failed|Failed to fetch/i.test(message)) return fallback;
  if (/10\s*MB|too large|file size/i.test(message)) return "That image is larger than 10 MB.";
  if (/png|jpg|jpeg|webp|mime|file type/i.test(message)) return "Please upload a PNG, JPG or WEBP image.";
  return message.length > 140 ? fallback : message;
}

export function filterUploadFiles(files: File[]) {
  const accepted: File[] = [];
  const errors: string[] = [];
  for (const file of files) {
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) {
      errors.push(`${file.name} must be a PNG, JPG or WEBP image.`);
      continue;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      errors.push(`${file.name} is larger than 10 MB.`);
      continue;
    }
    accepted.push(file);
  }
  return { accepted, errors };
}
