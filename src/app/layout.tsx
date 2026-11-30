import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { LanguageProvider } from "@/i18n";
import { ThemeProvider } from "@/lib/theme";
import AiChat from "@/components/ai-chat";
import "./globals.css";

/** Applies the saved theme before first paint — prevents light/dark flash. */
const themeBoot = `try{var t=localStorage.getItem("ecotrack-theme");if(t==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark"}}catch(e){}`;

export const metadata: Metadata = {
  applicationName: "EcoTrack",
  title: "EcoTrack — Personal Carbon Footprint Assessment",
  description:
    "Bilingual (English/Hindi) personal carbon footprint tracker: log transport, electricity, food and shopping activities, analyse emissions, and get personalised reduction recommendations.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "EcoTrack",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#166534",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="bg-mist text-inkxl antialiased">
        <ThemeProvider>
          <LanguageProvider>
            {children}
            <AiChat />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
