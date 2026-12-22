import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import { MotionPreference } from "@/components/ui/MotionPreference";
import { env } from "@/lib/env";
import "./globals.css";

const fell = localFont({
  variable: "--font-fell",
  src: [
    { path: "../fonts/im-fell-double-pica-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/im-fell-double-pica-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
});
const figtree = localFont({ variable: "--font-figtree", src: "../fonts/figtree-latin-wght-normal.woff2", weight: "300 900" });
const letter = localFont({ variable: "--font-letter", src: "../fonts/nothing-you-could-do-latin-400-normal.woff2", weight: "400" });

const description = "An anonymous wishing well. Leave a wish, find a stranger's, and send them a few kind words.";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: "The Wishing Department", template: "%s · The Wishing Department" },
  description,
  openGraph: { siteName: "The Wishing Department", title: "The Wishing Department", description, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#11132f", colorScheme: "dark" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" className={`${fell.variable} ${figtree.variable} ${letter.variable}`} suppressHydrationWarning>
      <body>
        {/* Applied before first paint, so a visitor who chose stillness never sees a flicker. */}
        <script nonce={nonce} suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("wd:still")==="1")document.documentElement.dataset.still=""}catch{}` }} />
        <MotionPreference>{children}</MotionPreference>
      </body>
    </html>
  );
}
