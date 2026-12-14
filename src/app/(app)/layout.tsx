import React from "react";
import { VoicelProvider } from "@/context/VoicelContext";
import AppShell from "@/components/AppShell";

export default function AppWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <VoicelProvider>
      <AppShell>{children}</AppShell>
    </VoicelProvider>
  );
}