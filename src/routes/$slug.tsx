import { createFileRoute, notFound } from "@tanstack/react-router";
import { useIsDesktop } from "@/hooks/use-breakpoint";
import { DesktopShell } from "@/components/shell/DesktopShell";
import { MobileShell } from "@/components/shell/MobileShell";
import { useStorePage } from "@/lib/cms-page";
import { StorePageBlocks } from "@/components/customer-care/StorePageBlocks";

export const Route = createFileRoute("/$slug")({
  component: CmsSlugPage,
});

function CmsSlugPage() {
  const { slug } = Route.useParams();
  const { page, loading, hasContent } = useStorePage(slug);
  const isDesktop = useIsDesktop();

  if (!loading && !page) throw notFound();

  const body = (
    <div className="mx-auto max-w-[900px] px-4 py-10 md:px-6">
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading page…</p>
      ) : (
        <>
          <h1 className="font-display text-3xl font-bold text-ink">{page?.title}</h1>
          {page?.subtitle ? <p className="mt-2 text-sm text-muted-foreground">{page.subtitle}</p> : null}
          <div className="mt-6">
            {hasContent && page ? <StorePageBlocks blocks={page.blocks} /> : <p className="text-sm text-muted-foreground">This page has no published content yet.</p>}
          </div>
        </>
      )}
    </div>
  );

  return isDesktop ? <DesktopShell active="Home">{body}</DesktopShell> : <MobileShell activeTop="home" activeBottom="home">{body}</MobileShell>;
}
