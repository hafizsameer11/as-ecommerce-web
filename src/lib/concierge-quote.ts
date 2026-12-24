export type ConciergeQuoteView = {
  total?: number;
  deposit?: number;
  amountDue?: number;
  amountDueNow?: number;
  status?: string;
};

function asNumber(v: unknown) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() && Number.isFinite(Number(v))) return Number(v);
  return undefined;
}

export function asQuoteView(raw: unknown): ConciergeQuoteView | null {
  if (!raw || typeof raw !== "object") return null;
  const root = raw as Record<string, unknown>;
  const nested = root.quote && typeof root.quote === "object" ? (root.quote as Record<string, unknown>) : null;
  const q = nested ?? root;
  const view = {
    total: asNumber(q.total),
    deposit: asNumber(q.deposit),
    amountDue: asNumber(q.amountDue),
    amountDueNow: asNumber(q.amountDueNow),
    status: typeof q.status === "string" ? q.status : undefined,
  };
  if (view.total == null && view.deposit == null && view.amountDue == null && view.amountDueNow == null && !view.status) {
    return nested ? asQuoteView(nested) : null;
  }
  return view;
}

export function quoteAmountDue(q: ConciergeQuoteView | null | undefined) {
  if (!q) return undefined;
  if (q.amountDueNow != null) return q.amountDueNow;
  if (q.amountDue != null) return q.amountDue;
  return undefined;
}
