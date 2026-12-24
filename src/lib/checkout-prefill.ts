import { accountApi } from "@/lib/api/account";
import { useAuth } from "@/lib/auth-store";
import { useCheckout } from "@/lib/checkout-store";

/** Copy the current default saved address into checkout for signed-in customers. */
export async function prefillCheckoutDefaultAddress() {
  if (!useAuth.getState().isLoggedIn) return;
  try {
    const rows = await accountApi.addresses();
    const pick = rows.find((a) => a.isDefault) ?? rows[0];
    if (!pick) return;
    const checkout = useCheckout.getState();
    checkout.setAddress({
      fullName: pick.recipient,
      address: pick.line1,
      apartment: pick.line2 ?? "",
      city: pick.city,
      state: pick.state,
      postal: pick.postalCode ?? "",
      country: pick.country === "NG" ? "Nigeria" : pick.country,
    });
    if (pick.phone && !checkout.contact.phone) checkout.setContact({ phone: pick.phone });
  } catch {
    // Address book is optional; checkout form stays editable.
  }
}
