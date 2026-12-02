import { Suspense } from "react";
import type { Metadata } from "next";
import { Loading } from "@/components/ui";
import { ClientDashboard } from "./ClientDashboard";

export const metadata: Metadata = { title: "Espace Client · NHANIK" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ClientDashboard />
    </Suspense>
  );
}
