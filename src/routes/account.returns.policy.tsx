import { createFileRoute } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { ReturnsInnerPage } from "@/components/account/ReturnsInnerPage";
import { policyItemsFromSettings } from "@/components/account/returnsInnerData";
import { usePublicSettings } from "@/lib/api/settings";

export const Route = createFileRoute("/account/returns/policy")({
  head: () => ({
    meta: [
      { title: "Return Policy - ASL ORIGINALS" },
      { name: "description", content: "Read our full return and refund policy at ASL ORIGINALS." },
      { property: "og:title", content: "Return Policy - ASL ORIGINALS" },
      { property: "og:description", content: "Return window, item condition, refund time, and more." },
    ],
  }),
  component: ReturnPolicyPage,
});

function ReturnPolicyPage() {
  const { data: publicSettings } = usePublicSettings();
  return (
    <>
      <ReturnsInnerPage
        pageTitle="Return Policy"
        title="Our Return & Refund Policy"
        intro="We want you to be completely satisfied with your purchase."
        items={policyItemsFromSettings(publicSettings)}
        footer="policy"
      />
      <Toaster position="top-center" />
    </>
  );
}
