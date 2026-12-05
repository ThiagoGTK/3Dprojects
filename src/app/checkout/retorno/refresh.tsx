"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Recarrega a página a cada 5 s enquanto o pagamento estiver pendente (máx. 5 min). */
export function RefreshOnPending() {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => { if (++n > 60) clearInterval(t); router.refresh(); }, 5000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
