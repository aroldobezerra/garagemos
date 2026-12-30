import type { Metadata } from "next";
import { PRODUCT_NAME } from "@/lib/brand";
import { Providers } from "./providers";
import { inter } from "@/lib/fonts";
import "./globals.css";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://garagemos.vercel.app").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${PRODUCT_NAME} - Sistema de gestão para oficinas mecânicas`,
    template: `%s | ${PRODUCT_NAME}`,
  },
  description: "Gestão de ordens de serviço para oficinas mecânicas. Do balcão à entrega, tudo em uma ordem só.",
  applicationName: PRODUCT_NAME,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: SITE_URL,
    siteName: PRODUCT_NAME,
    title: `${PRODUCT_NAME} - Sistema de gestão para oficinas mecânicas`,
    description: "Gestão de ordens de serviço para oficinas mecânicas. Do balcão à entrega, tudo em uma ordem só.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${PRODUCT_NAME} - Sistema de gestão para oficinas mecânicas`,
    description: "Gestão de ordens de serviço para oficinas mecânicas. Do balcão à entrega, tudo em uma ordem só.",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={inter.variable}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var t=localStorage.getItem("gestao-oficina:tema:v1");document.documentElement.dataset.theme=t==="dark"?"dark":"light"}catch(e){document.documentElement.dataset.theme="light"}',
          }}
        />
      </head>
      <body className={`${inter.className} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
