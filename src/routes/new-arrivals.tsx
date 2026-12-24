import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useIsDesktop } from "@/hooks/use-breakpoint";
import { DesktopShell } from "@/components/shell/DesktopShell";
import { MobileShell } from "@/components/shell/MobileShell";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ProductCard } from "@/components/shop/ProductCard";
import Pagination from "@/components/shop/Pagination";
import { ProductFilters, defaultFilters, type FilterState } from "@/components/shop/ProductFilters";
import { useStoreProducts } from "@/lib/catalog-query";
import { Sparkles, SlidersHorizontal, X } from "lucide-react";
import { buttonTap } from "@/lib/motion";

const PER_PAGE = 12;

export const Route = createFileRoute("/new-arrivals")({
  head: () => ({
    meta: [
      { title: "New Arrivals - ASL ORIGINALS" },
      { name: "description", content: "The latest drops at ASL ORIGINALS. Fresh fits, footwear, accessories and fragrances every week." },
      { property: "og:title", content: "New Arrivals - ASL ORIGINALS" },
      { property: "og:description", content: "Just in - the newest luxury pieces at ASL ORIGINALS." },
    ],
  }),
  component: NewArrivalsPage,
});

function NewArrivalsPage() {
  const isDesktop = useIsDesktop();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const { products: displayed, meta, loading } = useStoreProducts({
    preset: "new-arrivals",
    filters,
    page,
    pageSize: PER_PAGE,
  });
  const total = meta.total ?? displayed.length;
  const totalPages = Math.max(1, meta.pageCount ?? 1);
  const currentPage = Math.min(page, totalPages);

  useEffect(() => { setPage(1); }, [filters]);
  useEffect(() => {
    document.body.style.overflow = filterOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [filterOpen]);

  const content = (
    <div className={`${isDesktop ? "mx-auto max-w-[1400px] px-6" : "px-4"} py-6`}>
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-gold uppercase mb-1">
          <Sparkles className="h-3 w-3" /> Just Landed
        </div>
        <h1 className="font-display font-bold text-3xl md:text-4xl text-ink tracking-wide">New Arrivals</h1>
        <p className="text-[12px] text-muted-foreground mt-1">Fresh drops this week · {total} styles</p>
      </div>

      <div className="mb-4">
        <motion.button
          whileTap="tap"
          variants={buttonTap}
          onClick={() => setFilterOpen(true)}
          className="inline-flex items-center gap-1.5 border border-border rounded-[3px] px-3 py-2 text-[11px] font-semibold"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filter
        </motion.button>
      </div>

      {loading && displayed.length === 0 ? (
        <p className="py-16 text-center text-[13px] text-muted-foreground">Loading new arrivals…</p>
      ) : (
        <div className={`grid ${isDesktop ? "grid-cols-4 gap-4" : "grid-cols-2 gap-3"}`}>
          {displayed.map((p) => (
            <div key={p.id} onClick={() => navigate({ to: "/product/$id", params: { id: p.id } })}>
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      )}

      {!loading && displayed.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground text-sm">No products match your filters.</p>
      ) : null}

      <div className="mt-8">
        <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
      </div>

      <AnimatePresence>
        {filterOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setFilterOpen(false)}
              className="fixed inset-0 z-40 bg-black/50"
            />
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="fixed inset-x-0 bottom-0 h-[92vh] z-50 bg-background flex flex-col rounded-t-[28px] overflow-hidden shadow-[0_-8px_40px_rgba(0,0,0,0.25)]"
            >
              <div className="grid grid-cols-[auto_1fr_auto] items-center px-3 py-3.5 border-b border-border">
                <motion.button whileTap="tap" variants={buttonTap} onClick={() => setFilterOpen(false)} aria-label="Close">
                  <X className="h-5 w-5" />
                </motion.button>
                <h2 className="text-center text-sm font-display font-bold tracking-widest uppercase">Filters</h2>
                <button onClick={() => setFilters(defaultFilters)} className="text-[12px] text-muted-foreground hover:text-foreground">
                  Reset
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-2">
                <ProductFilters filters={filters} onChange={setFilters} showReset={false} />
              </div>
              <div className="p-3 border-t border-border">
                <button
                  onClick={() => setFilterOpen(false)}
                  className="w-full py-3.5 bg-ink text-white text-[12px] font-bold uppercase tracking-widest rounded-[3px]"
                >
                  Apply Filters
                </button>
                <div className="text-center text-[11px] text-muted-foreground mt-2">{total} items</div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );

  return isDesktop ? (
    <DesktopShell active="Shop">{content}</DesktopShell>
  ) : (
    <MobileShell activeBottom="shop" showTopTabs={false} headerVariant="shop">{content}</MobileShell>
  );
}
