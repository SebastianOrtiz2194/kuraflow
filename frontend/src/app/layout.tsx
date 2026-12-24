import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { DataProvider } from "@/components/layout/DataProvider";
import { ThemeWatcher } from "@/components/layout/ThemeWatcher";
import { ToastProvider } from "@/components/ui/Toast";
import { UserProvider } from "@/context/UserContext";
import { SITE } from "@/lib/site";
import { themeScript } from "@/lib/themeScript";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: SITE.title,
  description: SITE.description,
  manifest: "/manifest.json",
  openGraph: { title: SITE.title, description: SITE.description, url: SITE.url, siteName: SITE.name, locale: "en_US", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f0e3" },
    { media: "(prefers-color-scheme: dark)", color: "#231e1b" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Reading the headers also makes Next render on each request, so its own scripts get the nonce too.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ThemeWatcher />
        <DataProvider>
          <ToastProvider>
            <UserProvider>
              {children}
            </UserProvider>
          </ToastProvider>
        </DataProvider>
      </body>
    </html>
  );
}
