import "./services.css";
import "./style.css";
import "./community.css";
import "./feed.css";
import "./campus89.css";
import "./access.css";
import React from "react";
export const metadata = {
  title: "CampusOne · University services",
  description: "Your campus, from admission to alumni.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
