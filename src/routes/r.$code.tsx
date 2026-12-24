import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { loyaltyApi } from "@/lib/api/loyalty";
import { saveReferralCode } from "@/lib/referral-code";
import { useAuth } from "@/lib/auth-store";

export const Route = createFileRoute("/r/$code")({
  component: ReferralLanding,
});

function ReferralLanding() {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const openLogin = useAuth((s) => s.openLogin);

  useEffect(() => {
    const next = code.trim();
    if (!next) {
      void navigate({ to: "/", replace: true });
      return;
    }
    saveReferralCode(next);
    void loyaltyApi.clickReferral(next).catch(() => undefined);
    openLogin("signup", "/");
    void navigate({ to: "/", replace: true });
  }, [code, navigate, openLogin]);

  return <p className="p-6 text-[13px] text-muted-foreground">Opening your invite…</p>;
}
