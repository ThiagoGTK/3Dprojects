"use client";
/** "Baixar grátis" da vitrine: explica que downloads só existem na versão completa (nada é simulado). */
import { Download } from "lucide-react";
import { useStore } from "@/components/providers";

export function DemoDownloadButton() {
  const { toast } = useStore();
  return (
    <button type="button" className="btn-primary btn-lg w-full" onClick={() => toast("Downloads ficam disponíveis na versão completa da loja (com login). Esta é a vitrine de demonstração.", "info")}>
      <Download className="size-5" /> Baixar grátis
    </button>
  );
}
