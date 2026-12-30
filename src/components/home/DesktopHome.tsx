import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { DesktopShell } from "@/components/shell/DesktopShell";
import { StorefrontHomeBanner } from "@/components/shell/StorefrontHomeBanner";
import { HeroCarousel } from "./HeroCarousel";
import { TrustBadges } from "./TrustBadges";
import { CategoryGrid } from "./CategoryGrid";
import { ProductGrid } from "./ProductGrid";
import { TrendingCarousel } from "./TrendingCarousel";
import {
  ComingSoonSlotBanner,
  ConciergeSlotBanner,
  HomeEditSections,
} from "./HomeEditSections";
import { CollectionRail } from "./CollectionRail";
import { PromoBanner } from "./PromoBanner";
import promoImage from "@/assets/hero-sneakers.jpg";
import { bestSellers, newArrivals } from "@/lib/mock-data";
import { getDrops, formatDropDate, hydrateDrops, subscribeDrops } from "@/lib/coming-soon";
import { useCatalogVersion } from "@/lib/catalog-version";
import { usePublicSettings } from "@/lib/api/settings";
import { defaultDepositPct } from "@/lib/public-settings-format";
import { homeCollections, homeSlots, isComingSoonSlot } from "@/lib/home-merch";
import { isCatalogHydrated } from "@/lib/catalog-hydrate";

export function DesktopHome() {
  useCatalogVersion((s) => s.v);
  const [, tick] = useState(0);
  useEffect(() => {
    void hydrateDrops();
    return subscribeDrops(() => tick((n) => n + 1));
  }, []);
  const nextDrop = getDrops()[0];
  const { data: publicSettings, isLoading: settingsLoading } = usePublicSettings();
  const depositPct = nextDrop?.depositPct ?? defaultDepositPct(publicSettings);
  const depositFallback = settingsLoading
    ? "Secure upcoming drops with a deposit. Balance payable on release day."
    : nextDrop
      ? `${nextDrop.product.brand} ${nextDrop.product.name} lands ${formatDropDate(nextDrop.releaseAt)}. Secure your size with a ${depositPct}% deposit.`
      : `Secure upcoming drops with a ${depositPct}% deposit. Balance payable on release day.`;
  const hasComingSoonSlot = homeSlots.some(isComingSoonSlot);
  const heroCollection = homeCollections.hero[0];
  const row1 = homeCollections.row1[0];
  void tick;

  return (
    <DesktopShell active="Home">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
      >
        <HeroCarousel fullScreen />
        <StorefrontHomeBanner />
        <TrustBadges />
        {!isCatalogHydrated() ? (
          <div className="mx-auto max-w-[1600px] px-6 py-6 space-y-3" aria-busy="true" aria-label="Loading home">
            <div className="h-24 rounded-md bg-muted animate-pulse" />
            <div className="h-48 rounded-md bg-muted animate-pulse" />
          </div>
        ) : null}
        <div className="mx-auto max-w-[1600px]">
          <CategoryGrid />
          {heroCollection ? <CollectionRail collection={heroCollection} /> : null}
          <ProductGrid title="Best Sellers" products={bestSellers.slice(0, 5)} />
          {hasComingSoonSlot ? (
            <ComingSoonSlotBanner depositFallback={depositFallback} depositPct={depositPct} />
          ) : (
            <PromoBanner
              tag="Coming Soon"
              title={"RESERVE\nBEFORE IT DROPS."}
              subtitle={depositFallback}
              ctaLabel="View Drops"
              ctaTo="/coming-soon"
              secondaryCtaLabel={nextDrop ? "Reserve Now" : undefined}
              secondaryCtaTo={nextDrop ? `/drop/${nextDrop.id}` : undefined}
              image={nextDrop?.product.image ?? promoImage}
            />
          )}
          <ProductGrid title="New Arrivals" products={newArrivals.slice(0, 5)} />
          <ConciergeSlotBanner />
          <TrendingCarousel limit={12} />
          {row1 ? <CollectionRail collection={row1} /> : null}
          <HomeEditSections />
        </div>
      </motion.div>
    </DesktopShell>
  );
}
