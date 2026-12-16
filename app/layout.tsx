import type { Metadata } from "next";
import { PRODUCT_NAME } from "@/lib/brand";
import { Providers } from "./providers";
import { inter } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: PRODUCT_NAME,
  description: "Gestão de ordens de serviço para oficinas mecânicas.",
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
