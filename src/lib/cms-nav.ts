import { useEffect, useState } from "react";
import { cmsApi } from "@/lib/api/cms";

export type CmsNavLink = { title: string; href: string; slug: string };

export function useCmsNavigation() {
  const [header, setHeader] = useState<CmsNavLink[]>([]);
  const [footer, setFooter] = useState<CmsNavLink[]>([]);

  useEffect(() => {
    void cmsApi
      .navigation()
      .then((nav) => {
        setHeader(nav.header ?? []);
        setFooter(nav.footer ?? []);
      })
      .catch(() => {
        setHeader([]);
        setFooter([]);
      });
  }, []);

  return { header, footer };
}
