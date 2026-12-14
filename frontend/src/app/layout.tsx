import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StreamSphere | Entertainment, Your Way",
  description: "Discover movies, series and documentaries on StreamSphere.",
  applicationName: "StreamSphere"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}