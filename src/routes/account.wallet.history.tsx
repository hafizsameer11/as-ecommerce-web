import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { AccountInnerScaffold } from "@/components/account/AccountInnerScaffold";
import { useWallet } from "@/lib/wallet-store";

export const Route = createFileRoute("/account/wallet/history")({
  head: () => ({
    meta: [
      { title: "Transaction History - ASL ORIGINALS" },
      { name: "description", content: "View your ASL ORIGINALS wallet transaction history." },
    ],
  }),
  component: WalletHistoryPage,
});

function fmt(n: number) {
  return "₦" + n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function WalletHistoryPage() {
  const hydrate = useWallet((s) => s.hydrate);
  const txns = useWallet((s) => s.txns);
  const hydrated = useWallet((s) => s.hydrated);
  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <>
      <AccountInnerScaffold title="Transaction History" subtitle="All wallet credits and debits." activeId="wallet" backTo="/account/wallet">
        {!hydrated ? (
          <p className="text-[13px] text-muted-foreground">Loading transactions…</p>
        ) : txns.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">No wallet transactions yet.</p>
        ) : (
          <div className="divide-y divide-border rounded-xl border border-border bg-card px-4">
            {txns.map((t) => (
              <div key={t.id} className="flex items-center gap-3 py-3">
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold truncate">{t.title}</div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {t.date} · {t.time}
                    {t.sub ? ` · ${t.sub}` : ""}
                  </div>
                </div>
                <div className={`text-[13px] font-semibold shrink-0 ${t.type === "Credit" ? "text-ink" : "text-rose-600"}`}>
                  {t.type === "Credit" ? "+" : "-"}
                  {fmt(t.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </AccountInnerScaffold>
      <Toaster position="top-center" />
    </>
  );
}
