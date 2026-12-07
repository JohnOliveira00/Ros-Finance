import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = { title: { default: "Rosé Finance", template: "%s · Rosé Finance" }, applicationName: "Rosé Finance", appleWebApp: { title: "Rosé Finance", capable: true }, description: "Um olhar cuidadoso para suas finanças pessoais e as do seu salão.", robots: { index: false, follow: false } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body><a href="#conteudo" className="skip-link">Ir para o conteúdo</a>{children}<Toaster richColors position="bottom-right" closeButton toastOptions={{ style: { fontFamily: "Inter, sans-serif", borderRadius: 14 } }} /></body></html>;
}
