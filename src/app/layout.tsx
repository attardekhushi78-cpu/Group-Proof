import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GroupProof — Fair Contribution Evidence & Viva Review",
  description:
    "Academic group project contribution ledger, invisible work recognition, Red Zone health alerts, and role-separated AI viva preparation.",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('gp-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-[#f7f7f5] text-[#111315] dark:bg-[#0b0d10] dark:text-[#f1f3f5] transition-colors">
        {children}
      </body>
    </html>
  );
}
