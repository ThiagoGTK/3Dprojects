"use client";
/** Galeria do produto: renders + aba "3D" com o visualizador interativo. */
import dynamic from "next/dynamic";
import Image from "next/image";
import { useState } from "react";
import { Box } from "lucide-react";

const ModelViewer = dynamic(() => import("./model-viewer").then((m) => m.ModelViewer), { ssr: false, loading: () => <div className="skeleton h-full w-full" /> });

export function ProductGallery({ images, title, previewUrl }: { images: { url: string; alt: string | null }[]; title: string; previewUrl: string | null }) {
  // índice -1 = visualizador 3D
  const [active, setActive] = useState(0);
  const current = images[active];
  return (
    // min-w-0: dentro do grid da página, sem isto a faixa de miniaturas "estica" a coluna
    // além da largura da tela no celular (itens de grid não encolhem abaixo do conteúdo).
    <div className="min-w-0">
      <div className="card relative aspect-[4/3] overflow-hidden">
        {active === -1 && previewUrl ? (
          <ModelViewer url={previewUrl} className="h-full w-full" />
        ) : current ? (
          <Image src={current.url} alt={current.alt ?? title} fill priority sizes="(max-width:1024px) 100vw, 60vw" className="object-cover" />
        ) : (
          <div className="grid h-full place-items-center text-subtle">Sem imagens</div>
        )}
        {previewUrl && active !== -1 && (
          <button onClick={() => setActive(-1)} className="btn absolute bottom-3 right-3 border border-white/10 bg-black/60 text-white backdrop-blur hover:bg-black/80">
            <Box className="size-4" /> Ver em 3D
          </button>
        )}
      </div>
      <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
        {images.map((img, i) => (
          <button key={img.url} onClick={() => setActive(i)} className={`relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${active === i ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`} aria-label={`Imagem ${i + 1}`}>
            <Image src={img.url} alt="" fill sizes="96px" className="object-cover" />
          </button>
        ))}
        {previewUrl && (
          <button onClick={() => setActive(-1)} className={`grid aspect-[4/3] w-24 shrink-0 place-items-center rounded-xl border-2 bg-surface-2 text-xs font-semibold transition ${active === -1 ? "border-primary text-fg" : "border-line text-muted hover:text-fg"}`}>
            <span className="flex flex-col items-center gap-1"><Box className="size-5 text-accent" /> 3D</span>
          </button>
        )}
      </div>
    </div>
  );
}
