import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SandboxClient } from "./SandboxClient";

export const metadata: Metadata = {
  title: "Sandbox",
  robots: { index: false, follow: false },
};

export default function SandboxPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <SandboxClient />;
}
