import type { ReactNode } from "react";
import { CheckoutPage } from "@/components/checkout/CheckoutPage";
import { useCheckoutGuard } from "@/hooks/use-auth-guard";
import { useAuth } from "@/lib/auth-store";

export function CheckoutAuthGate({
  title,
  step,
  children,
}: {
  title: string;
  step: 2 | 3 | 4 | 5;
  children: ReactNode;
}) {
  const ok = useCheckoutGuard();
  const openLogin = useAuth((s) => s.openLogin);
  if (ok) return <>{children}</>;
  return (
    <CheckoutPage title={title} step={step}>
      <div className="py-10 text-center space-y-3">
        <h1 className="font-display text-xl font-bold">Sign in to continue</h1>
        <p className="text-[13px] text-muted-foreground">Checkout needs an account while guest checkout is off.</p>
        <button
          type="button"
          onClick={() => openLogin("signin")}
          className="inline-flex h-11 px-6 items-center rounded bg-ink text-white text-[12px] font-semibold"
        >
          Sign in
        </button>
      </div>
    </CheckoutPage>
  );
}
