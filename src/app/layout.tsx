import type { Metadata } from "next"
import { Archivo, Geist, Geist_Mono } from "next/font/google"
import { ThemeProvider } from "next-themes"
import "./globals.css"

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })
// Display face (page titles, KPI numbers): variable width axis lets it run wide and blocky like the logo.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] })

export const metadata: Metadata = {
  title: { default: "TEC Inventory", template: "%s · TEC Inventory" },
  description: "Inventory and project tracker for the TEC tech club",
}

/**
 * Shared by the homepage ((site)), the club app ((app) — sidebar, dashboard, admin) and the project-team portal
 * ((portal) — /team). It reads no cookies and no database, so the homepage is a static page served from the CDN;
 * the app and the portal add their session-aware providers in their own layouts (AppProviders).
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${archivo.variable} antialiased`}>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
