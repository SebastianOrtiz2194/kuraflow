import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { ThemeWatcher } from "@/components/layout/ThemeWatcher";
import { ToastProvider } from "@/components/ui/Toast";
import { UserProvider } from "@/context/UserContext";
import { themeScript } from "@/lib/themeScript";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://kuraflow.com'),
  title: "KuraFlow | Master Japanese & English",
  description: "Experience a smarter way to learn languages with KuraFlow's adaptive SRS and gamified learning engine.",
  manifest: "/manifest.json",
  keywords: ["language learning", "japanese", "english", "spaced repetition", "srs", "gamified learning"],
  authors: [{ name: "KuraFlow Team" }],
  openGraph: {
    title: "KuraFlow | Master Japanese & English",
    description: "Experience a smarter way to learn languages with KuraFlow's adaptive SRS and gamified learning engine.",
    url: "https://kuraflow.com",
    siteName: "KuraFlow",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "KuraFlow Cover Image",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "KuraFlow | Master Japanese & English",
    description: "Experience a smarter way to learn languages with KuraFlow's adaptive SRS and gamified learning engine.",
    images: ["/opengraph-image"],
  },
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
        <ToastProvider>
          <UserProvider>
            {children}
          </UserProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
