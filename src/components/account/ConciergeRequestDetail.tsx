import { useEffect, useState } from "react";
import { toast } from "sonner";
import { loyaltyApi, koboToNaira } from "@/lib/api/loyalty";
import { useNavigate } from "@tanstack/react-router";
import { asQuoteView, quoteAmountDue } from "@/lib/concierge-quote";

const naira = (kobo: number) => `₦${koboToNaira(kobo).toLocaleString()}`;

export function ConciergeRequestDetail({ id }: { id: string }) {
  const nav = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [request, setRequest] = useState<Awaited<ReturnType<typeof loyaltyApi.getConciergeRequest>> | null>(null);
  const [quote, setQuote] = useState<Record<string, unknown> | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Awaited<ReturnType<typeof loyaltyApi.getConciergeMessages>>["messages"]>([]);
  const [draft, setDraft] = useState("");
  const [chatBusy, setChatBusy] = useState(false);

  const reload = async () => {
    const row = await loyaltyApi.getConciergeRequest(id);
    setRequest(row);
    try {
      const q = await loyaltyApi.getConciergeQuote(id);
      setQuote(q as Record<string, unknown>);
    } catch {
      setQuote(null);
    }
    try {
      const chat = await loyaltyApi.getConciergeMessages(id);
      setMessages(chat.messages ?? []);
    } catch {
      setMessages([]);
    }
  };

  const sendChat = async () => {
    const text = draft.trim();
    if (!text || chatBusy) return;
    setChatBusy(true);
    try {
      await loyaltyApi.sendConciergeMessage(id, text);
      setDraft("");
      const chat = await loyaltyApi.getConciergeMessages(id);
      setMessages(chat.messages ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send message");
    } finally {
      setChatBusy(false);
    }
  };

  useEffect(() => {
    setLoadError(null);
    setRequest(null);
    void reload().catch((err) => {
      const message = err instanceof Error ? err.message : "Could not load request";
      setLoadError(message);
      toast.error(message);
    });
  }, [id]);

  const cancel = async () => {
    if (busy) return;
    setBusy("cancel");
    try {
      await loyaltyApi.cancelConciergeRequest(id, "Cancelled by customer");
      toast.success("Request cancelled");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cancel failed");
    } finally {
      setBusy(null);
    }
  };

  const decline = async () => {
    if (busy) return;
    setBusy("decline");
    try {
      await loyaltyApi.declineConciergeQuote(id);
      toast.success("Quote declined");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Decline failed");
    } finally {
      setBusy(null);
    }
  };

  const pay = () => {
    nav({ to: "/concierge/payment", search: { requestId: id } });
  };

  if (loadError && !request) {
    return (
      <div className="py-8 space-y-3">
        <p className="text-[13px] text-red-700">{loadError}</p>
        <button type="button" onClick={() => void reload().catch((err) => setLoadError(err instanceof Error ? err.message : "Could not load request"))} className="text-[12px] font-semibold underline">
          Try again
        </button>
      </div>
    );
  }

  if (!request) {
    return <p className="text-[13px] text-muted-foreground py-8">Loading request…</p>;
  }

  const q = asQuoteView(quote ?? request.quote);
  const amountDue = quoteAmountDue(q);
  const canPay =
    q &&
    (request.statusKey === "quoted" ||
      request.statusKey === "payment_pending" ||
      request.statusKey === "approved" ||
      request.cartStatus === "Payment Pending");

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex gap-4 items-start">
        {request.image ? (
          <img src={request.image} alt="" className="h-20 w-20 rounded-md object-cover bg-muted" />
        ) : null}
        <div>
          <h2 className="font-display text-xl font-bold">{request.itemName}</h2>
          <p className="text-[12px] text-muted-foreground mt-1">Request {request.number ?? request.id}</p>
          <p className="text-[13px] mt-2">{request.statusNote || request.status}</p>
        </div>
      </div>

      {q ? (
        <div className="border border-border rounded-lg p-4 space-y-2 text-[13px]">
          <div className="font-semibold">Quote</div>
          {q.total != null ? (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total</span>
              <span>{naira(q.total)}</span>
            </div>
          ) : null}
          {q.deposit != null ? (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Deposit</span>
              <span>{naira(q.deposit)}</span>
            </div>
          ) : null}
          {amountDue != null ? (
            <div className="flex justify-between font-semibold">
              <span>Amount due</span>
              <span>{naira(amountDue)}</span>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2 pt-2">
            {canPay ? (
              <button type="button" onClick={pay} className="bg-ink text-white text-[12px] font-semibold px-4 py-2 rounded-md">
                Pay quote
              </button>
            ) : null}
            {request.statusKey === "quoted" ? (
              <button
                type="button"
                disabled={busy === "decline"}
                onClick={() => void decline()}
                className="border border-border text-[12px] font-semibold px-4 py-2 rounded-md"
              >
                Decline quote
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="border border-border rounded-lg p-4 space-y-3">
        <div className="font-semibold text-[13px]">Conversation</div>
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {messages.length === 0 ? (
            <p className="text-[12px] text-muted-foreground">No messages yet.</p>
          ) : messages.map((m) => (
            <div key={m.id} className={`text-[13px] ${m.sender === "customer" ? "text-right" : ""}`}>
              <div className="text-[11px] text-muted-foreground">{m.authorName}</div>
              <div className="whitespace-pre-wrap">{m.text}</div>
              {(m.attachments ?? []).map((a) => (
                <a key={a.url} href={a.url} target="_blank" rel="noreferrer" className="block text-[12px] underline">
                  {a.name}
                </a>
              ))}
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Reply to your advisor…"
            rows={2}
            className="flex-1 border border-border rounded-md px-3 py-2 text-[13px]"
          />
          <button
            type="button"
            disabled={!draft.trim() || chatBusy}
            onClick={() => void sendChat()}
            className="bg-ink text-white text-[12px] font-semibold px-4 py-2 rounded-md self-end disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </div>

      {request.canCancel !== false && !["completed", "cancelled"].includes((request.statusKey || "").toLowerCase()) ? (
        <button
          type="button"
          disabled={busy === "cancel"}
          onClick={() => void cancel()}
          className="text-[12px] font-semibold text-red-700 underline"
        >
          Cancel request
        </button>
      ) : null}
    </div>
  );
}
