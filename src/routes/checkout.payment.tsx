import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { Toaster, toast } from "sonner";
import { CreditCard, Building2, Truck, ArrowRight, ArrowLeft, Tag, X, Lock, CircleCheck, Gift, Wallet } from "lucide-react";
import { CheckoutPage } from "@/components/checkout/CheckoutPage";
import { CheckoutAuthGate } from "@/components/checkout/CheckoutAuthGate";
import { naira } from "@/components/checkout/checkoutData";
import { useCheckout, shippingFor, shippingDisplay } from "@/lib/checkout-store";
import { useCartSubtotal } from "@/lib/cart-store";
import { useMyCoupons } from "@/lib/my-coupons-store";
import { paymentBrands } from "@/components/checkout/PaymentBrandLogos";
import { useAuth } from "@/lib/auth-store";
import { useWallet } from "@/lib/wallet-store";
import { usePublicSettings } from "@/lib/api/settings";
import { walletCheckoutEnabled } from "@/lib/public-settings-format";


export const Route = createFileRoute("/checkout/payment")({
  head: () => ({ meta: [{ title: "Checkout: Payment - ASL ORIGINALS" }] }),
  component: PaymentPage,
});

function PaymentPage() {
  const navigate = useNavigate();
  const pay = useCheckout((s) => s.payment);
  const setPay = useCheckout((s) => s.setPayment);
  const couponCode = useCheckout((s) => s.coupon);
  const discountPct = useCheckout((s) => s.discountPct);
  const discountAmount = useCheckout((s) => s.discountAmount);
  const applyCoupon = useCheckout((s) => s.applyCoupon);
  const removeCoupon = useCheckout((s) => s.removeCoupon);
  const giftCard = useCheckout((s) => s.giftCard);
  const giftCardApplied = useCheckout((s) => s.giftCardApplied);
  const applyGiftCard = useCheckout((s) => s.applyGiftCard);
  const removeGiftCard = useCheckout((s) => s.removeGiftCard);
  const syncSession = useCheckout((s) => s.syncSession);
  const delivery = useCheckout((s) => s.delivery);
  const address = useCheckout((s) => s.address);
  const pickupLocations = useCheckout((s) => s.pickupLocations);
  const pickupLocationId = useCheckout((s) => s.pickupLocationId);
  const payWithWallet = useCheckout((s) => s.useWallet);
  const setUseWallet = useCheckout((s) => s.setUseWallet);
  const walletApplied = useCheckout((s) => s.walletApplied);
  const isLoggedIn = useAuth((s) => s.isLoggedIn);
  const walletBalance = useWallet((s) => s.balance);
  const hydrateWallet = useWallet((s) => s.hydrate);
  const { data: publicSettings } = usePublicSettings();
  const walletOn = walletCheckoutEnabled(publicSettings);

  useEffect(() => {
    void syncSession();
  }, [syncSession]);

  useEffect(() => {
    if (isLoggedIn && walletOn) void hydrateWallet();
  }, [isLoggedIn, walletOn, hydrateWallet]);

  const subtotal = useCartSubtotal();
  const discount = discountAmount > 0 ? Math.round(discountAmount) : Math.round(subtotal * (discountPct / 100));
  const shipping = shippingFor(delivery, address.state);
  const sessionReady = useCheckout((s) => s.sessionReady);
  const shipLabel = shippingDisplay(delivery, shipping, sessionReady);

  const myCoupons = useMyCoupons((s) => s.coupons);
  const [coupon, setCoupon] = useState(couponCode ?? "");
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);
  const [gc, setGc] = useState(giftCard ?? "");
  const [gcSuccess, setGcSuccess] = useState<string | null>(null);
  const onApplyGc = async () => {
    const res = await applyGiftCard(gc);
    if (res.ok) {
      setGcSuccess(res.message);
      toast.success(res.message);
    } else {
      setGcSuccess(null);
      toast.error(res.message);
    }
  };
  const onApply = async (raw?: string) => {
    const code = raw ?? coupon;
    setCoupon(code);
    const res = await applyCoupon(code);
    if (res.ok) {
      setCouponSuccess(`Coupon applied - ${res.pct}% off`);
      toast.success(`Coupon applied - ${res.pct}% off`);
    } else {
      setCouponSuccess(null);
      toast.error(res.message);
    }
  };


  // One checkout path: Paystack hosted page (card + bank transfer + USSD).
  // Older "card" / "bank" picks were the same gateway split three ways — treat them as this option.
  const opts = [
    {
      id: "paystack" as const,
      label: "Card, bank & USSD",
      desc: "Visa, Mastercard, Verve, bank transfer or USSD",
      Icon: CreditCard,
      badge: (
        <span className="flex items-center gap-2">
          {paymentBrands.map((b) => (
            <img key={b.name} src={b.src} alt={`${b.name} accepted`} loading="lazy" className="h-6 w-auto object-contain" />
          ))}
        </span>
      ),
    },
  ];
  const activePay = pay === "bank" || pay === "card" ? "paystack" : pay;

  return (
    <CheckoutAuthGate title="Payment" step={3}>
      <CheckoutPage title="Payment" step={3}>
        <div className="space-y-5">
          <div>
            <h1 className="font-display text-xl md:text-2xl font-bold">Payment</h1>
            <p className="text-[13px] text-muted-foreground mt-1">Choose your preferred payment method.</p>
          </div>

          <section>
            <h2 className="text-[15px] font-semibold mb-3">Coupon Code</h2>
              <div className="space-y-1 max-w-md">
                <label className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Promo code</label>
                <div className="flex items-center gap-1.5">
                  <input
                    value={coupon}
                    onChange={(e) => setCoupon(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") onApply(); }}
                    placeholder="Enter promo code"
                    className="min-w-0 flex-1 h-8 rounded bg-muted px-2.5 text-[11px] placeholder:text-[11px] placeholder:text-muted-foreground/80 focus:outline-none focus:ring-1 focus:ring-ink"
                  />
                  <button type="button" onClick={() => onApply()} className="h-8 px-3 rounded bg-ink text-white text-[11px] font-semibold hover:opacity-90 shrink-0">Apply</button>
                </div>
              </div>
                {couponCode && (
                  <div className="mt-3 space-y-3">
                    {couponSuccess && (
                      <div role="status" className="flex items-center gap-2 rounded border border-border bg-card px-3 py-2.5 text-[12px] font-semibold text-foreground shadow-sm">
                        <CircleCheck className="h-4 w-4 shrink-0" />
                        <span>{couponSuccess}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-3 rounded bg-ink px-3 py-2.5 text-white">
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold truncate">{couponCode}</div>
                        <div className="text-[10.5px] text-white/80">{discountPct}% off applied · You saved {naira(discount)}</div>
                      </div>
                      <button
                        onClick={() => { removeCoupon(); setCoupon(""); setCouponSuccess(null); toast("Coupon removed"); }}
                        className="shrink-0 p-1 hover:bg-white/10 rounded"
                        aria-label="Remove coupon"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
                {myCoupons.length > 0 && (
                  <div className="mt-3">
                    <div className="text-[11px] uppercase tracking-widest text-muted-foreground font-bold mb-1.5">Your coupons</div>
                    <div className="flex flex-wrap gap-2">
                      {myCoupons.map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => onApply(c.code)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-gold/40 bg-gold/5 text-[11px] font-semibold text-ink hover:bg-gold/10"
                          title={c.label}
                        >
                          <Tag className="h-3 w-3 text-gold" /> {c.code} · {c.pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                )}
          </section>

          <section>
            <h2 className="text-[15px] font-semibold mb-3">Gift card</h2>
            <div className="space-y-1 max-w-md">
              <label className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Card code</label>
              <div className="flex items-center gap-1.5">
                <input
                  value={gc}
                  onChange={(e) => setGc(e.target.value.toUpperCase())}
                  onKeyDown={(e) => { if (e.key === "Enter") void onApplyGc(); }}
                  placeholder="GC-1234-5678"
                  className="min-w-0 flex-1 h-8 rounded bg-muted px-2.5 text-[11px] font-mono uppercase placeholder:normal-case placeholder:font-sans focus:outline-none focus:ring-1 focus:ring-ink"
                />
                <button type="button" onClick={() => void onApplyGc()} className="h-8 px-3 rounded bg-ink text-white text-[11px] font-semibold hover:opacity-90 shrink-0">Apply</button>
              </div>
              <Link to="/customer-care/gift-cards" className="text-[11px] font-semibold underline text-muted-foreground">Check balance without checking out</Link>
            </div>
            {giftCard && (
              <div className="mt-3 space-y-3">
                {gcSuccess && (
                  <div role="status" className="flex items-center gap-2 rounded border border-border bg-card px-3 py-2.5 text-[12px] font-semibold text-foreground shadow-sm">
                    <CircleCheck className="h-4 w-4 shrink-0" />
                    <span>{gcSuccess}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 rounded bg-ink px-3 py-2.5 text-white">
                  <div className="min-w-0 flex items-center gap-2">
                    <Gift className="h-4 w-4 shrink-0" />
                    <div>
                      <div className="text-[12px] font-semibold font-mono truncate">{giftCard}</div>
                      {giftCardApplied > 0 && (
                        <div className="text-[10.5px] text-white/80">{naira(giftCardApplied)} applied to this order</div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => { removeGiftCard(); setGc(""); setGcSuccess(null); toast("Gift card removed"); }}
                    className="shrink-0 p-1 hover:bg-white/10 rounded"
                    aria-label="Remove gift card"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </section>

          <section>
            <h2 className="text-[15px] font-semibold mb-3">1. Delivery Method</h2>
            <div className="rounded-md border border-ink ring-1 ring-ink px-3 py-3 flex items-center gap-3 bg-background">
              <span className="h-4 w-4 rounded-full border-2 border-ink grid place-items-center"><span className="h-2 w-2 rounded-full bg-ink" /></span>
              {delivery === "ship" ? <Truck className="h-5 w-5" strokeWidth={1.75} /> : <Building2 className="h-5 w-5" strokeWidth={1.75} />}
              <div className="flex-1">
                <div className="text-[14px] font-semibold">{delivery === "ship" ? "Ship to Address" : "Pick Up In Store"}</div>
                <div className="text-[12px] text-muted-foreground">{delivery === "ship" ? "Have your order delivered to your doorstep." : (pickupLocations.find((l) => l.id === pickupLocationId)?.name ?? "Pick-up in store")}</div>
              </div>
              <div className="text-[13px] font-semibold">{shipLabel}</div>
            </div>
            <Link to="/checkout/information" className="mt-2 inline-block text-[12px] font-semibold underline">Change delivery method</Link>
          </section>

          <section>
            <h2 className="text-[15px] font-semibold mb-3">2. Payment Method</h2>
            <div className="space-y-2">
              {opts.map((o) => {
                const active = activePay === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setPay(o.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 border rounded-md text-left ${active ? "border-ink ring-1 ring-ink" : "border-border hover:bg-muted/40"}`}
                  >
                    <span className={`h-4 w-4 rounded-full border-2 grid place-items-center ${active ? "border-ink" : "border-muted-foreground"}`}>
                      {active && <span className="h-2 w-2 rounded-full bg-ink" />}
                    </span>
                    <o.Icon className="h-5 w-5" strokeWidth={1.75} />
                    <div className="flex-1">
                      <div className="text-[14px] font-semibold">{o.label}</div>
                      <div className="text-[12px] text-muted-foreground">{o.desc}</div>
                    </div>
                    {o.badge}
                  </button>
                );
              })}
            </div>
            {isLoggedIn && walletOn ? (
              <button
                type="button"
                onClick={() => setUseWallet(!payWithWallet)}
                className={`mt-3 w-full flex items-center gap-3 px-3 py-3 border rounded-md text-left ${payWithWallet ? "border-ink ring-1 ring-ink" : "border-border hover:bg-muted/40"}`}
              >
                <span className={`h-4 w-4 rounded border-2 grid place-items-center ${payWithWallet ? "border-ink bg-ink" : "border-muted-foreground"}`}>
                  {payWithWallet ? <span className="h-2 w-2 bg-white" /> : null}
                </span>
                <Wallet className="h-5 w-5" strokeWidth={1.75} />
                <div className="flex-1">
                  <div className="text-[14px] font-semibold">ASL Wallet</div>
                  <div className="text-[12px] text-muted-foreground">
                    Balance {naira(walletBalance)}{payWithWallet && walletApplied > 0 ? ` · ${naira(walletApplied)} applied` : ""}
                  </div>
                </div>
              </button>
            ) : null}
            <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
              <Lock className="h-3 w-3" /> Secured by Paystack — we never store your card details.
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/checkout/information" className="text-[13px] font-semibold underline flex items-center gap-1">
              <ArrowLeft className="h-4 w-4" /> Return to Information
            </Link>
            <button
              onClick={() => {
                if (pay !== "paystack") setPay("paystack");
                void syncSession().finally(() => navigate({ to: "/checkout/review" }));
              }}
              className="flex-1 md:flex-none md:min-w-[280px] bg-ink text-white py-3.5 rounded-md text-sm font-semibold hover:opacity-90 flex items-center justify-center gap-2"
            >
              Continue to Review <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </CheckoutPage>
      <Toaster position="top-center" />
    </CheckoutAuthGate>
  );
}
