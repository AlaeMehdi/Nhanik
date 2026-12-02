import { Suspense } from "react";
import type { Metadata } from "next";
import { Loading } from "@/components/ui";
import { ProviderDashboard } from "./ProviderDashboard";

export const metadata: Metadata = { title: "Console Prestataire B2B · NHANIK" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ProviderDashboard />
    </Suspense>
  );
}
