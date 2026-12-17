import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Nav from "./Nav";
import Providers from "./providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Property Listings · Homes and spaces across Ethiopia",
  description: "Browse apartments, villas and commercial spaces across Ethiopia. Owners list and publish properties; renters save favourites.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body style={{ margin: 0, fontFamily: "var(--font-geist-sans), Arial, sans-serif", backgroundColor: "#f5f5f5" }}>
        <Nav />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
