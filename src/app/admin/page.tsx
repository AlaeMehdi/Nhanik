import { Suspense } from "react";
import type { Metadata } from "next";
import { Loading } from "@/components/ui";
import { AdminDashboard } from "./AdminDashboard";

export const metadata: Metadata = { title: "Console Administration · NHANIK" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <AdminDashboard />
    </Suspense>
  );
}
