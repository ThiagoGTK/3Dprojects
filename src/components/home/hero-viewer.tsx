"use client";
import dynamic from "next/dynamic";

// O visualizador 3D só roda no navegador (WebGL), por isso ssr: false
const ModelViewer = dynamic(() => import("@/components/product/model-viewer").then((m) => m.ModelViewer), {
  ssr: false,
  loading: () => <div className="skeleton h-full w-full" />,
});

export function HeroViewer({ url }: { url: string }) {
  return <ModelViewer url={url} className="h-full w-full" showControls={false} initialColor="#a78bfa" />;
}
