import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useIsDesktop } from "@/hooks/use-breakpoint";
import { DesktopShell } from "@/components/shell/DesktopShell";
import { MobileShell } from "@/components/shell/MobileShell";
import { cmsApi, type StoreBlogCard } from "@/lib/api/cms";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Journal - ASL ORIGINALS" },
      { name: "description", content: "House notes, fit guides and concierge stories from ASL ORIGINALS." },
    ],
  }),
  component: BlogIndexPage,
});

function BlogIndexPage() {
  const isDesktop = useIsDesktop();
  const [posts, setPosts] = useState<StoreBlogCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void cmsApi
      .blog({ pageSize: 24 })
      .then((res) => setPosts(res.data))
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, []);

  const body = (
    <div className="mx-auto max-w-[1100px] px-4 py-10 md:px-6">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Journal</p>
      <h1 className="font-display text-3xl font-bold text-ink mt-2">Stories from the house</h1>
      {loading ? (
        <p className="mt-8 text-sm text-muted-foreground">Loading stories…</p>
      ) : posts.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">No stories published yet.</p>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {posts.map((post) => (
            <Link
              key={post.id}
              to="/blog/$slug"
              params={{ slug: post.slug }}
              className="block rounded-lg border border-black/10 p-5 hover:border-ink/40"
            >
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{post.category.name}</div>
              <h2 className="mt-2 font-display text-xl font-semibold text-ink">{post.title}</h2>
              {post.excerpt ? <p className="mt-2 text-sm text-muted-foreground">{post.excerpt}</p> : null}
              <div className="mt-3 text-[12px] text-muted-foreground">
                {post.author.name} · {post.readingMinutes} min read
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );

  return isDesktop ? <DesktopShell active="Home">{body}</DesktopShell> : <MobileShell activeTop="home" activeBottom="home">{body}</MobileShell>;
}
