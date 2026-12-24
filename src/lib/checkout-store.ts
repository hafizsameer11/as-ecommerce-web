import { create } from "zustand";
import { persist } from "zustand/middleware";
import { commerceApi, koboToNaira, type CheckoutSnapshot, type PickupLocation } from "@/lib/api/commerce";

export type DeliveryMethod = "ship" | "pickup";
export type PaymentMethod = "paystack" | "bank" | "card";

export type CheckoutAddress = {
  fullName: string;
  address: string;
  apartment: string;
  city: string;
  state: string;
  postal: string;
  country: string;
};

export function formatCheckoutAddress(address: CheckoutAddress): string {
  return [address.address, address.apartment, address.city, address.state, address.postal, address.country]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
}

export type CheckoutContact = {
  email: string;
  phone: string;
  subscribe: boolean;
};

type CheckoutState = {
  contact: CheckoutContact;
  address: CheckoutAddress;
  delivery: DeliveryMethod;
  payment: PaymentMethod;
  coupon: string | null;
  giftCard: string | null;
  giftCardApplied: number;
  discountPct: number;
  discountAmount: number;
  shippingAmount: number;
  shippingQuoted: boolean;
  shipFeeAmount: number;
  shipFeeQuoted: boolean;
  subtotalAmount: number;
  totalAmount: number;
  shippingRateId: string | null;
  pickupLocationId: string | null;
  shippingOptions: unknown[];
  pickupLocations: PickupLocation[];
  useWallet: boolean;
  walletApplied: number;
  sessionReady: boolean;
  placeOrderIdempotencyKey: string | null;
  setContact: (patch: Partial<CheckoutContact>) => void;
  setAddress: (patch: Partial<CheckoutAddress>) => void;
  setDelivery: (m: DeliveryMethod) => void;
  setPayment: (m: PaymentMethod) => void;
  setPickupLocationId: (id: string) => void;
  setUseWallet: (on: boolean) => void;
  applyCoupon: (code: string) => Promise<{ ok: boolean; pct: number; message: string }>;
  removeCoupon: () => void;
  applyGiftCard: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeGiftCard: () => void;
  syncSession: () => Promise<void>;
  getPlaceOrderIdempotencyKey: () => string;
  clearPlaceOrderIdempotencyKey: () => void;
};

function firstOptionId(list: unknown[] | undefined): string | null {
  const row = list?.[0] as { id?: string } | undefined;
  return row?.id ?? null;
}

function applySnapshot(
  set: (partial: Partial<CheckoutState>) => void,
  get: () => CheckoutState,
  snap: CheckoutSnapshot
) {
  const patch: Partial<CheckoutState> = {
    shippingOptions: snap.shippingOptions ?? get().shippingOptions,
    pickupLocations: snap.pickupLocations ?? get().pickupLocations,
    sessionReady: true,
  };
  if (snap.session?.pickupLocationId) patch.pickupLocationId = snap.session.pickupLocationId;
  if (snap.session?.useWallet !== undefined) patch.useWallet = !!snap.session.useWallet;
  if (snap.totals?.walletApplied !== undefined) patch.walletApplied = koboToNaira(snap.totals.walletApplied);
  if (snap.session?.shippingRateId) patch.shippingRateId = snap.session.shippingRateId;
  if (snap.session?.couponCode !== undefined) {
    patch.coupon = snap.session.couponCode ?? null;
  }
  if (snap.session?.giftCardCode !== undefined) {
    patch.giftCard = snap.session.giftCardCode ?? null;
  }
  if (snap.totals?.giftCardApplied !== undefined) {
    patch.giftCardApplied = koboToNaira(snap.totals.giftCardApplied);
  }
  if (snap.totals) {
    const sub = snap.totals.subtotal || 0;
    const disc = snap.totals.discount || 0;
    patch.discountAmount = koboToNaira(disc);
    patch.shippingQuoted = snap.totals.shipping != null;
    patch.shippingAmount = snap.totals.shipping != null ? koboToNaira(snap.totals.shipping) : 0;
    if (get().delivery === "ship" && snap.totals.shipping != null) {
      patch.shipFeeAmount = koboToNaira(snap.totals.shipping);
      patch.shipFeeQuoted = true;
    }
    patch.subtotalAmount = koboToNaira(sub);
    patch.totalAmount = koboToNaira(snap.totals.total ?? 0);
    patch.discountPct = sub > 0 ? Math.round((disc / sub) * 100) : 0;
  }
  set(patch);
}

const initialContact: CheckoutContact = {
  email: "",
  phone: "",
  subscribe: false,
};

const initialAddress: CheckoutAddress = {
  fullName: "",
  address: "",
  apartment: "",
  city: "",
  state: "",
  postal: "",
  country: "Nigeria",
};

/** All online methods use Paystack hosted checkout (card + bank + USSD). */
function mapPayment(_m: PaymentMethod): string {
  return "paystack";
}

export const useCheckout = create<CheckoutState>()(
  persist(
    (set, get) => ({
      contact: initialContact,
      address: initialAddress,
      delivery: "ship",
      payment: "paystack",
      coupon: null,
      giftCard: null,
      giftCardApplied: 0,
      discountPct: 0,
      discountAmount: 0,
      shippingAmount: 0,
      shippingQuoted: false,
      shipFeeAmount: 0,
      shipFeeQuoted: false,
      subtotalAmount: 0,
      totalAmount: 0,
      shippingRateId: null,
      pickupLocationId: null,
      shippingOptions: [],
      pickupLocations: [],
      useWallet: false,
      walletApplied: 0,
      sessionReady: false,
      placeOrderIdempotencyKey: null,
      setContact: (patch) => set((s) => ({ contact: { ...s.contact, ...patch } })),
      setAddress: (patch) => set((s) => ({ address: { ...s.address, ...patch } })),
      setDelivery: (m) => {
        if (m === "pickup") {
          set({ delivery: m, shippingAmount: 0, shippingQuoted: true });
        } else {
          const quoted = get().shipFeeQuoted;
          set({
            delivery: m,
            shippingAmount: quoted ? get().shipFeeAmount : 0,
            shippingQuoted: quoted,
          });
        }
        void get().syncSession();
      },
      setPayment: (m) => set({ payment: m }),
      setPickupLocationId: (id) => {
        set({ pickupLocationId: id });
        void get().syncSession();
      },
      setUseWallet: (on) => {
        set({ useWallet: on });
        void get().syncSession();
      },
      syncSession: async () => {
        const s = get();
        try {
          let snap = await commerceApi.getCheckout();
          applySnapshot(set, get, snap);

          let pickupLocationId =
            s.pickupLocationId ?? snap.session?.pickupLocationId ?? firstOptionId(snap.pickupLocations);
          let shippingRateId =
            s.shippingRateId ?? snap.session?.shippingRateId ?? firstOptionId(snap.shippingOptions);

          if (s.delivery === "pickup" && !pickupLocationId) {
            pickupLocationId = firstOptionId(get().pickupLocations);
          }
          if (s.delivery === "ship" && !shippingRateId) {
            shippingRateId = firstOptionId(get().shippingOptions);
          }

          snap = await commerceApi.patchCheckout({
            contact: {
              email: s.contact.email,
              phone: s.contact.phone || undefined,
              subscribe: s.contact.subscribe,
            },
            delivery: s.delivery,
            address:
              s.delivery === "ship"
                ? {
                    fullName: s.address.fullName,
                    address: s.address.address,
                    apartment: s.address.apartment || undefined,
                    city: s.address.city,
                    state: s.address.state,
                    postal: s.address.postal || undefined,
                    country: s.address.country || "NG",
                    phone: s.contact.phone || undefined,
                  }
                : undefined,
            paymentMethod: mapPayment(s.payment),
            pickupLocationId: s.delivery === "pickup" ? pickupLocationId : null,
            shippingRateId: s.delivery === "ship" ? shippingRateId : null,
            useWallet: s.useWallet,
          });
          applySnapshot(set, get, snap);
          if (pickupLocationId) set({ pickupLocationId });
          if (shippingRateId) set({ shippingRateId });
        } catch (err) {
          console.warn("[checkout] sync failed", err);
        }
      },
      getPlaceOrderIdempotencyKey: () => {
        const existing = get().placeOrderIdempotencyKey;
        if (existing) return existing;
        const key = `po_${crypto.randomUUID()}`;
        set({ placeOrderIdempotencyKey: key });
        return key;
      },
      clearPlaceOrderIdempotencyKey: () => set({ placeOrderIdempotencyKey: null }),
      applyCoupon: async (raw) => {
        const code = raw.trim().toUpperCase();
        if (!code) return { ok: false, pct: 0, message: "Enter a coupon code" };
        try {
          await get().syncSession();
          const res = await commerceApi.applyCoupon(code);
          const disc = res.coupon?.discount ?? res.checkout?.totals?.discount ?? 0;
          const sub = res.checkout?.totals?.subtotal ?? 0;
          const pct = sub > 0 ? Math.round((disc / sub) * 100) : 0;
          if (res.checkout) applySnapshot(set, get, res.checkout);
          set({
            coupon: res.coupon?.code ?? code,
            discountPct: pct,
            discountAmount: koboToNaira(disc),
          });
          return { ok: true, pct, message: res.message || `${pct}% off applied` };
        } catch (err) {
          set({ coupon: null, discountPct: 0, discountAmount: 0 });
          return {
            ok: false,
            pct: 0,
            message: err instanceof Error ? err.message : "Invalid coupon code",
          };
        }
      },
      removeCoupon: () => {
        set({ coupon: null, discountPct: 0, discountAmount: 0 });
        void commerceApi.removeCoupon().catch(() => undefined);
      },
      applyGiftCard: async (raw) => {
        const code = raw.trim().toUpperCase();
        if (code.length < 4) return { ok: false, message: "Enter a gift card code" };
        try {
          await get().syncSession();
          const res = await commerceApi.applyGiftCard(code);
          if (res.checkout) applySnapshot(set, get, res.checkout);
          set({
            giftCard: res.giftCard?.code ?? code,
            giftCardApplied: koboToNaira(res.giftCard?.applied ?? 0),
          });
          return { ok: true, message: res.message };
        } catch (err) {
          set({ giftCard: null, giftCardApplied: 0 });
          return { ok: false, message: err instanceof Error ? err.message : "Invalid gift card" };
        }
      },
      removeGiftCard: () => {
        set({ giftCard: null, giftCardApplied: 0 });
        void commerceApi.removeGiftCard().catch(() => undefined);
      },
    }),
    {
      name: "asl-checkout",
      partialize: (s) => {
        const { sessionReady: _ready, ...rest } = s;
        return rest;
      },
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.sessionReady = false;
        if (state.shipFeeAmount == null) {
          state.shipFeeAmount = state.delivery === "ship" ? (state.shippingAmount ?? 0) : 0;
        }
        if (state.shipFeeQuoted == null) {
          state.shipFeeQuoted = state.delivery === "ship" ? !!state.shippingQuoted : false;
        }
      },
    }
  )
);

/** Server checkout shipping (kobo→naira). Pickup is always 0. */
export function shippingFor(delivery: DeliveryMethod, _state?: string): number {
  if (delivery === "pickup") return 0;
  const s = useCheckout.getState();
  if (s.delivery === "pickup") return s.shipFeeQuoted ? s.shipFeeAmount : 0;
  return s.shippingAmount;
}

export function shippingDisplay(
  delivery: DeliveryMethod,
  shipping: number,
  sessionReady: boolean,
  shippingQuoted = useCheckout.getState().shippingQuoted,
): string {
  if (delivery === "pickup") return "Free";
  if (!sessionReady || !shippingQuoted) return "Calculating…";
  if (shipping === 0) return "Free";
  return `₦${shipping.toLocaleString()}`;
}

export function checkoutTotalFallback(subtotal: number, discount: number, shipping: number): number {
  const fromApi = useCheckout.getState().totalAmount;
  if (fromApi > 0) return fromApi;
  return subtotal - discount + shipping;
}
