import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { saveReferralCode } from "@/lib/referral-code";
import { loyaltyApi } from "@/lib/api/loyalty";
import { useAuth } from "@/lib/auth-store";
import { Toaster } from "sonner";
import { useIsDesktop } from "@/hooks/use-breakpoint";
import { MobileHome } from "@/components/home/MobileHome";
import { DesktopHome } from "@/components/home/DesktopHome";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  const isDesktop = useIsDesktop();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref")?.trim();
    if (ref) {
      saveReferralCode(ref);
      void loyaltyApi.clickReferral(ref).catch(() => undefined);
      useAuth.getState().openLogin("signup", "/");
    }
  }, []);

  useEffect(() => {
    if (isDesktop) {
      setReady(true);
      return;
    }
    const seen = sessionStorage.getItem("asl-splash-seen");
    const hasRef = Boolean(new URLSearchParams(window.location.search).get("ref")?.trim());
    if (!seen && !hasRef) {
      sessionStorage.setItem("asl-splash-seen", "1");
      navigate({ to: "/splash", replace: true });
      return;
    }
    if (hasRef) sessionStorage.setItem("asl-splash-seen", "1");
    setReady(true);
  }, [isDesktop, navigate]);

  if (!ready && !isDesktop) return null;

  return (
    <>
      {isDesktop ? <DesktopHome /> : <MobileHome />}
      <Toaster position="top-center" />
    </>
  );
}
