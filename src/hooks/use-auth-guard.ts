import { useEffect } from "react";
import { useAuth } from "@/lib/auth-store";
import { usePublicSettings } from "@/lib/api/settings";
import { guestCheckoutAllowed } from "@/lib/public-settings-format";

/**
 * Client-side fake auth gate. Opens the login modal when the user is not
 * logged in, keeping them on the current page. Prototype-only - no server
 * enforcement.
 */
export function useAuthGuard() {
  const isLoggedIn = useAuth((s) => s.isLoggedIn);
  const openLogin = useAuth((s) => s.openLogin);

  useEffect(() => {
    if (!isLoggedIn) {
      openLogin("signin");
    }
  }, [isLoggedIn, openLogin]);

  return isLoggedIn;
}

/**
 * Checkout gate: signed-in users and guests (when public settings `checkout.guestCheckout`
 * is enabled) pass straight through. Otherwise prompts sign-in once settings have loaded.
 */
export function useCheckoutGuard() {
  const isLoggedIn = useAuth((s) => s.isLoggedIn);
  const authHydrated = useAuth((s) => s.hydrated);
  const openLogin = useAuth((s) => s.openLogin);
  const { data: settings, isLoading } = usePublicSettings();
  const guestOk = guestCheckoutAllowed(settings);
  useEffect(() => {
    if (isLoggedIn || guestOk || isLoading || !authHydrated) return;
    openLogin("signin");
  }, [isLoggedIn, guestOk, isLoading, authHydrated, openLogin]);
  return isLoggedIn || guestOk;
}
