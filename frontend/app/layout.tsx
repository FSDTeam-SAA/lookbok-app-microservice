import type { Metadata, Viewport } from "next";
import { Audiowide, Space_Grotesk } from "next/font/google";
import "./globals.css";

const audiowide = Audiowide({
  variable: "--font-audiowide",
  weight: "400",
  subsets: ["latin"],
});

const grotesk = Space_Grotesk({
  variable: "--font-grotesk",
  subsets: ["latin"],
});

const description = "black lace, cold chrome and quiet colours. no likes, no comments, just looks.";

export const metadata: Metadata = {
  title: "my lookbook",
  description,
  applicationName: "my lookbook",
  openGraph: { type: "website", title: "my lookbook", description },
  twitter: { card: "summary", title: "my lookbook", description },
};

export const viewport: Viewport = {
  themeColor: "#2a0a0c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${audiowide.variable} ${grotesk.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
