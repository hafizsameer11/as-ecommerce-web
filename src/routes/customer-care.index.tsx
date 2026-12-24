import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { careNav } from "@/components/customer-care/customerCareData";
import { CustomerCareScaffold } from "@/components/customer-care/CustomerCareScaffold";

export const Route = createFileRoute("/customer-care/")({
  head: () => ({
    meta: [{ title: "Customer Care - ASL ORIGINALS" }],
  }),
  component: CustomerCareHub,
});

function CustomerCareHub() {
  return (
    <CustomerCareScaffold activeId="" title="Customer Care" subtitle="Policies, tracking and support.">
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {careNav.map((item, idx) => (
          <Link
            key={item.id}
            to={item.to}
            className={`flex items-center gap-3 px-4 py-3 hover:bg-muted/30 ${idx !== careNav.length - 1 ? "border-b border-border" : ""}`}
          >
            <item.Icon className="h-4 w-4" />
            <span className="flex-1 text-[13px] font-medium">{item.label}</span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </CustomerCareScaffold>
  );
}
