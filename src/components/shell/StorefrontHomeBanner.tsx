import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, X } from "lucide-react";
import { cmsApi, type StoreBanner } from "@/lib/api/cms";
import { useAuth } from "@/lib/auth-store";

const DISMISSED_KEY = "asl-dismissed-homepage-banners";

function readDismissed(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(sessionStorage.getItem(DISMISSED_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

export function StorefrontHomeBanner() {
  const isLoggedIn = useAuth((state) => state.isLoggedIn);
  const [items, setItems] = useState<StoreBanner[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setDismissed(readDismissed());
    setMounted(true);
    const device = window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop";
    void cmsApi.banners({ placement: "homepage", device }).then(setItems).catch(() => setItems([]));
  }, []);

  const banner = useMemo(() => {
    if (!mounted) return undefined;
    return items
      .filter((item) => {
        const audience = item as StoreBanner & { audience?: string };
        const matchesAudience =
          !audience.audience ||
          audience.audience === "all" ||
          (audience.audience === "guest" && !isLoggedIn) ||
          (audience.audience === "member" && isLoggedIn) ||
          audience.audience === "vip";
        return !dismissed.includes(item.id) && matchesAudience;
      })
      .sort((a, b) => a.priority - b.priority)[0];
  }, [dismissed, isLoggedIn, items, mounted]);

  if (!banner) return null;

  const dismiss = () => {
    const next = [...dismissed, banner.id];
    setDismissed(next);
    try {
      sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    } catch {
      // The strip can still be dismissed for the current render.
    }
  };

  return (
    <aside
      className="relative mx-auto mt-4 max-w-[1600px] px-4 md:px-6"
      aria-label="Homepage promotion"
    >
      <div
        className="relative overflow-hidden rounded-md px-5 py-3 text-center"
        style={{ background: banner.bg, color: banner.fg }}
      >
        <p className="text-[12px] font-semibold md:text-[13px]">
          {banner.message}
          {banner.cta && banner.linkTo ? (
            <Link
              to={banner.linkTo}
              className="ml-2 inline-flex items-center gap-0.5 border-b font-bold"
              style={{ borderColor: banner.accent, color: banner.accent }}
            >
              {banner.cta}
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          ) : null}
        </p>
        {banner.dismissible ? (
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss promotion"
            className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </aside>
  );
}
