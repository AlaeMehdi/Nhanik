import { Suspense } from "react";
import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { Loading } from "@/components/ui";
import { Booking } from "./Booking";

export const metadata: Metadata = { title: "Réserver un créneau garanti · NHANIK" };

export default function Page() {
  return (
    <div className="container page-shell">
      <div className="page-header">
        <div>
          <span className="eyebrow">Réservation garantie &lt; 60 secondes</span>
          <h1>Réserver un créneau à prix ferme</h1>
          <p>Aucun prépaiement requis au pilote. Votre piste ou pont est bloqué instantanément.</p>
        </div>
        <span className="badge badge-success"><Icon name="shield-check" /> Prix annoncé garanti · 0 DH frais cachés</span>
      </div>
      <Suspense fallback={<Loading />}>
        <Booking />
      </Suspense>
    </div>
  );
}
