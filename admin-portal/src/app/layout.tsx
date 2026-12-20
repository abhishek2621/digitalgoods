import type { Metadata } from "next";
import { AdminAuthProvider } from "@/context/AdminAuthContext";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "DigitalGoods Admin",
    template: "%s · DigitalGoods Admin",
  },
  description:
    "Shopify-inspired commerce admin portal for DigitalGoods products, bundles, private .zip releases, orders, licenses, customers, analytics, and promo codes.",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-text-primary">
        <AdminAuthProvider>{children}</AdminAuthProvider>
      </body>
    </html>
  );
}
