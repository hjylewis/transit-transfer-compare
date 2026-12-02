import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: { default: "Transfer Compare", template: "%s · Transfer Compare" },
  description: "Live CTA transfer comparison",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      {/* Browser extensions (e.g. Grammarly) add attributes to <body> before hydration. */}
      <body
        suppressHydrationWarning
        className="mx-auto max-w-2xl px-4 pb-10 font-sans antialiased"
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
