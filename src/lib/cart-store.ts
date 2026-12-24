import { create } from "zustand";
import { persist } from "zustand/middleware";
import { commerceApi, mapCartViewToItems, getGuestToken, setGuestToken } from "@/lib/api/commerce";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";
import { getProductById, maxOrderQty, qtyCapMessage } from "@/lib/shop-data";

export type CartItem = {
  id: string;
  productId: string;
  name: string;
  variant: string;
  size?: string;
  color?: string;
  qty: number;
  price: number;
  image: string;
  issue?: string | null;
};

type CartState = {
  items: CartItem[];
  guestToken: string | null;
  busy: boolean;
  add: (item: Omit<CartItem, "id" | "qty"> & { qty?: number }) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  refresh: () => Promise<void>;
  mergeGuestCart: () => Promise<void>;
};

function applyCart(set: (p: Partial<CartState>) => void, cart: Awaited<ReturnType<typeof commerceApi.getCart>>) {
  if (cart.guestToken) setGuestToken(cart.guestToken);
  set({
    items: mapCartViewToItems(cart),
    guestToken: cart.guestToken ?? getGuestToken(),
    busy: false,
  });
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      guestToken: null,
      busy: false,
      refresh: async () => {
        try {
          set({ busy: true });
          const cart = await commerceApi.getCart();
          applyCart(set, cart);
        } catch (err) {
          console.warn("[cart] refresh failed", err);
          set({ busy: false });
        }
      },
      mergeGuestCart: async () => {
        const token = get().guestToken || getGuestToken();
        if (!token) {
          await get().refresh();
          return;
        }
        try {
          set({ busy: true });
          const cart = await commerceApi.mergeCart(token);
          setGuestToken(null);
          applyCart(set, { ...cart, guestToken: null });
        } catch (err) {
          console.warn("[cart] merge failed", err);
          await get().refresh();
        }
      },
      add: (item) => {
        const qty = item.qty ?? 1;
        // Optimistic local merge for snappy UI
        const key = `${item.productId}-${item.size ?? ""}-${item.color ?? ""}`;
        set((s) => {
          const existing = s.items.find(
            (x) => x.productId === item.productId && x.size === item.size && x.color === item.color
          );
          if (existing) {
            return {
              items: s.items.map((x) =>
                x.productId === item.productId && x.size === item.size && x.color === item.color
                  ? { ...x, qty: Math.min(10, x.qty + qty) }
                  : x
              ),
            };
          }
          return {
            items: [
              ...s.items,
              {
                ...item,
                id: key,
                qty,
              },
            ],
          };
        });

        void commerceApi
          .addItem({
            productId: item.productId,
            size: item.size,
            color: item.color,
            qty,
          })
          .then((cart) => applyCart(set, cart))
          .catch((err) => {
            console.warn("[cart] add failed", err);
            toast.error(err instanceof ApiError ? err.message : "Could not add to bag");
            void get().refresh();
          });
      },
      setQty: (id, qty) => {
        if (qty > 10) toast.error("Maximum quantity reached");
        const line = get().items.find((x) => x.id === id);
        const product = line ? getProductById(line.productId) : undefined;
        const cap = product ? maxOrderQty(product, line?.size) : 10;
        if (qty > cap) toast.error(product ? (qtyCapMessage(product, line?.size, qty) ?? "Maximum quantity reached") : "Maximum quantity reached");
        const next = Math.max(1, Math.min(cap, qty));
        set((s) => ({
          items: s.items.map((x) => (x.id === id ? { ...x, qty: next } : x)),
        }));
        void commerceApi
          .updateItem(id, { qty: next })
          .then((cart) => applyCart(set, cart))
          .catch((err) => {
            console.warn("[cart] setQty failed", err);
            toast.error(err instanceof ApiError ? err.message : "Could not update quantity");
            void get().refresh();
          });
      },
      remove: (id) => {
        set((s) => ({ items: s.items.filter((x) => x.id !== id) }));
        void commerceApi
          .removeItem(id)
          .then((cart) => applyCart(set, cart))
          .catch((err) => {
            console.warn("[cart] remove failed", err);
            toast.error(err instanceof ApiError ? err.message : "Could not remove item");
            void get().refresh();
          });
      },
      clear: () => {
        set({ items: [] });
        void commerceApi
          .clearCart()
          .then((cart) => applyCart(set, cart))
          .catch(() => set({ items: [], busy: false }));
      },
    }),
    {
      name: "asl-cart",
      partialize: (s) => ({ guestToken: s.guestToken }),
    }
  )
);

export const useCartCount = () =>
  useCart((s) => s.items.reduce((n, x) => n + x.qty, 0));
export const useCartSubtotal = () =>
  useCart((s) => s.items.reduce((n, x) => n + x.qty * x.price, 0));
