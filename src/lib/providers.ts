import "server-only";
import type { Category, Package, Provider } from "@/generated/prisma/client";
import type { SlotView } from "./domain";
import { formatDateFr } from "./time";

export type Cert = { title: string; ref: string; status: string };

export function serializeProvider(
  p: Provider & { category: Category; packages: Package[] },
  slots: SlotView[] = [],
  opts: { includeInactivePackages?: boolean } = {},
) {
  const packages = p.packages
    .filter((k) => opts.includeInactivePackages || k.active)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((k) => ({ id: k.id, name: k.name, duration: k.duration, price: k.price, capacity: k.capacity, active: k.active }));
  const activePrices = p.packages.filter((k) => k.active).map((k) => k.price);
  return {
    id: p.id,
    name: p.name,
    type: p.typeId,
    typeLabel: p.category.providerLabel,
    categoryActive: p.category.active,
    city: p.city,
    district: p.district,
    address: p.address,
    hours: p.hours,
    equipment: p.equipment,
    capacity: p.capacity,
    waitGuaranteeMin: p.waitGuaranteeMin,
    rating: Math.round(p.rating * 10) / 10,
    reviewsCount: p.reviewsCount,
    verified: p.verificationStatus === "VERIFIED",
    coords: { x: p.mapX, y: p.mapY },
    settings: {
      autoConfirm: p.autoConfirm,
      whatsappAlerts: p.whatsappAlerts,
      offPeakDiscountEnabled: p.offPeakDiscountEnabled,
      bufferMin: p.bufferMin,
    },
    legal: {
      rc: p.rc,
      ice: p.ice,
      patente: p.patente,
      agrement: p.agrement,
      insurance: p.insurance,
      inspectedAt: p.inspectedAt ? formatDateFr(p.inspectedAt) : "En attente",
      certs: (Array.isArray(p.certs) ? p.certs : []) as Cert[],
    },
    minPrice: activePrices.length ? Math.min(...activePrices) : 0,
    packages,
    slots,
    openSlots: slots.filter((s) => s.status === "open").length,
  };
}

export type ProviderDTO = ReturnType<typeof serializeProvider>;
