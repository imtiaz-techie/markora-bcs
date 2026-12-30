import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Hind_Siliguri } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// Both families draw Bangla and Latin together, so mixed questions keep one voice.
const display = Anek_Bangla({ variable: "--font-display", subsets: ["latin", "bengali"], weight: ["500", "600", "700", "800"] });
const body = Hind_Siliguri({ variable: "--font-body", subsets: ["latin", "bengali"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "MARKORA BCS — BCS Preliminary mock exams", template: "%s · MARKORA BCS" },
  description: "Timed BCS Preliminary mock exams with negative marking, a Mistake Vault that brings back what you missed, and AI study help in Bangla and English.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f6f7fb" }, { media: "(prefers-color-scheme: dark)", color: "#0f1320" }] };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          {children}
          <Toaster position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
