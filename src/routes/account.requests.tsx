import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/account/requests")({
  component: () => <Outlet />,
});
