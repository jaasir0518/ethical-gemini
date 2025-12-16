import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ethical Gemini - AI Voice Twin",
  description: "Create and manage your AI voice twin with consent controls",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
