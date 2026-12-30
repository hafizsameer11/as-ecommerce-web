import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useIsDesktop } from "@/hooks/use-breakpoint";
import { DesktopShell } from "@/components/shell/DesktopShell";
import { MobileShell } from "@/components/shell/MobileShell";
import { cmsApi, type StoreBlogPost } from "@/lib/api/cms";

export const Route = createFileRoute("/blog/$slug")({
  component: BlogPostPage,
});

function BlogPostPage() {
  const { slug } = Route.useParams();
  const isDesktop = useIsDesktop();
  const [post, setPost] = useState<StoreBlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    setLoading(true);
    setMissing(false);
    void cmsApi
      .blogPost(slug)
      .then(setPost)
      .catch(() => {
        setPost(null);
        setMissing(true);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (!loading && missing) throw notFound();

  const body = (
    <div className="mx-auto max-w-[760px] px-4 py-10 md:px-6">
      <Link to="/blog" className="text-[12px] uppercase tracking-wider text-muted-foreground hover:text-ink">
        Journal
      </Link>
      {loading || !post ? (
        <p className="mt-6 text-sm text-muted-foreground">Loading story…</p>
      ) : (
        <>
          <p className="mt-4 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{post.category.name}</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink">{post.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {post.author.name} · {post.readingMinutes} min read
          </p>
          {post.excerpt ? <p className="mt-4 text-base text-ink/80">{post.excerpt}</p> : null}
          <div
            className="prose prose-sm mt-8 max-w-none text-ink"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />
          {post.related.length > 0 ? (
            <div className="mt-12 border-t border-black/10 pt-6">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Related</div>
              <ul className="mt-3 space-y-2">
                {post.related.map((item) => (
                  <li key={item.id}>
                    <Link to="/blog/$slug" params={{ slug: item.slug }} className="text-sm font-medium text-ink hover:underline">
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      )}
    </div>
  );

  return isDesktop ? <DesktopShell active="Home">{body}</DesktopShell> : <MobileShell activeTop="home" activeBottom="home">{body}</MobileShell>;
}
