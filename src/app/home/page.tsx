import { Suspense } from "react";
import Dashboard, { DashboardLoading } from "./dashboard";

export default function HomePage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <Dashboard />
    </Suspense>
  );
}
