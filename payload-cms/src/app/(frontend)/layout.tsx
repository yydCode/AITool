import type { ReactNode } from "react";

import "./styles.css";

export const metadata = {
  title: "Payload CMS",
  description: "Official Payload CMS Admin for ToolWebsite",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
