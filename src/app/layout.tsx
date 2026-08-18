import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "ResQRoute — Healthcare, closer to you.",
  description:
    "ResQRoute is a rural healthcare platform for Smart India Hackathon 2026: hospital bed availability, doctors, ambulances, video consultation, digital prescriptions and an AI health assistant.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
