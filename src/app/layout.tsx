import type { Metadata } from "next";
import { Bowlby_One_SC } from "next/font/google";
import { AuthProvider } from "@/components/AuthProvider";
import "./globals.css";

const bowlby = Bowlby_One_SC({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bowlby",
});

export const metadata: Metadata = {
  title: "Mala Pronta | Checklist de viagem",
  description: "Planeje sua mala com sugestões flexíveis e um checklist feito do seu jeito.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body className={bowlby.variable}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
