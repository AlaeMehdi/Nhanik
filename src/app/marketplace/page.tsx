import { Suspense } from "react";
import type { Metadata } from "next";
import { Marketplace } from "./Marketplace";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Marketplace · Centres automobiles vérifiés · NHANIK" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Marketplace />
    </Suspense>
  );
}
