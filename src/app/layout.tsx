import type { Metadata } from "next";
import { Cairo, Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AuthModal } from "@/components/AuthModal";
import { LegalModal } from "@/components/LegalModal";
import { getMe } from "@/lib/me";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
const cairo = Cairo({ variable: "--font-cairo", subsets: ["arabic", "latin"], weight: ["500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "NHANIK · Plateforme SaaS & Marketplace Services Automobiles au Maroc",
  description:
    "Réservez lavage, vidange, visite technique et plaques chez des prestataires vérifiés RC & ICE : créneau garanti, prix annoncé, suivi en direct.",
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect x='12' y='12' width='76' height='76' rx='16' fill='%2317283A' stroke='%23D7A934' stroke-width='4'/%3E%3Ctext x='50' y='63' font-size='44' font-weight='800' fill='%23D7A934' text-anchor='middle' font-family='Inter,sans-serif'%3EN%3C/text%3E%3C/svg%3E",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const me = await getMe();
  return (
    <html lang="fr" dir="ltr" className={`${inter.variable} ${cairo.variable}`}>
      <body>
        <AppProvider initialUser={me}>
          <Navbar />
          <main id="app-main">{children}</main>
          <Footer />
          <AuthModal />
          <LegalModal />
        </AppProvider>
      </body>
    </html>
  );
}
