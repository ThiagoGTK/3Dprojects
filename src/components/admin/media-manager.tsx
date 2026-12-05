"use client";
/**
 * Gerenciador de mídia do produto: upload de imagens/renders, arquivos 3D privados
 * (STL/3MF/OBJ) e prévia 3D. Usa XMLHttpRequest para mostrar o progresso do envio.
 */
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Box, FileUp, ImagePlus, Lock, Star, Trash2, UploadCloud } from "lucide-react";
import { deleteFileAction, deleteImageAction, removePreviewAction, setCoverImageAction } from "@/app/actions/admin";
import { ActionButton } from "./action-button";
import { useStore } from "@/components/providers";
import { formatBytes } from "@/lib/utils";

type Img = { id: string; url: string; alt: string | null };
type File3D = { id: string; filename: string; format: string; sizeBytes: number };

function upload(productId: string, kind: string, file: File, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const fd = new FormData();
    fd.append("productId", productId);
    fd.append("kind", kind);
    fd.append("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(JSON.parse(xhr.responseText || "{}").error ?? "Falha no envio")));
    xhr.onerror = () => reject(new Error("Falha de conexão"));
    xhr.send(fd);
  });
}

function Uploader({ productId, kind, accept, multiple, label, hint, icon: Icon }: { productId: string; kind: string; accept: string; multiple?: boolean; label: string; hint: string; icon: typeof FileUp }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const router = useRouter();
  const { toast } = useStore();
  async function handle(files: FileList | null) {
    if (!files?.length) return;
    for (const f of Array.from(files)) {
      try {
        await upload(productId, kind, f, (p) => setProgress(`${f.name}: ${p}%`));
        toast(`${f.name} enviado`);
      } catch (e) {
        toast(`${f.name}: ${(e as Error).message}`, "error");
      }
    }
    setProgress(null);
    if (input.current) input.current.value = "";
    router.refresh();
  }
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files); }}
      onClick={() => !progress && input.current?.click()}
      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center transition ${drag ? "border-primary bg-primary/10" : "border-line-strong hover:border-primary/60 hover:bg-surface-2"}`}
    >
      <input ref={input} type="file" accept={accept} multiple={multiple} hidden onChange={(e) => handle(e.target.files)} />
      {progress ? <UploadCloud className="size-7 animate-pulse text-primary" /> : <Icon className="size-7 text-primary" />}
      <p className="text-sm font-medium">{progress ?? label}</p>
      <p className="text-xs text-subtle">{hint}</p>
    </div>
  );
}

export function MediaManager({ productId, images, files, previewUrl }: { productId: string; images: Img[]; files: File3D[]; previewUrl: string | null }) {
  return (
    <div className="space-y-6">
      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">Imagens e renders</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((img, i) => (
            <div key={img.id} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-surface-2">
              <Image src={img.url} alt={img.alt ?? ""} fill sizes="200px" className="object-cover" />
              {i === 0 && <span className="badge absolute left-2 top-2 bg-primary text-white">Capa</span>}
              <div className="absolute inset-x-2 bottom-2 flex justify-end gap-1.5 opacity-0 transition group-hover:opacity-100">
                {i > 0 && <ActionButton action={setCoverImageAction.bind(null, img.id)} className="btn-sm btn-outline bg-black/70" title="Definir como capa"><Star className="size-3.5" /></ActionButton>}
                <ActionButton action={deleteImageAction.bind(null, img.id)} confirm="Excluir esta imagem?" className="btn-sm btn-danger bg-black/70" title="Excluir"><Trash2 className="size-3.5" /></ActionButton>
              </div>
            </div>
          ))}
        </div>
        <Uploader productId={productId} kind="image" accept="image/*" multiple label="Arraste imagens ou clique para enviar" hint="JPG, PNG, WEBP · até 8 MB cada · a primeira imagem é a capa" icon={ImagePlus} />
      </section>

      <section className="card space-y-4 p-6">
        <div className="flex items-center justify-between"><h2 className="font-semibold">Arquivos para download</h2><span className="flex items-center gap-1 text-xs text-subtle"><Lock className="size-3.5" /> Armazenamento privado</span></div>
        {files.length > 0 && (
          <ul className="space-y-2">
            {files.map((f) => (
              <li key={f.id} className="flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-2.5 text-sm">
                <span className="badge bg-primary/15 text-primary">{f.format}</span>
                <span className="flex-1 truncate">{f.filename}</span>
                <span className="text-subtle">{formatBytes(f.sizeBytes)}</span>
                <a href={`/api/download/${f.id}`} className="btn-ghost btn-sm">Baixar</a>
                <ActionButton action={deleteFileAction.bind(null, f.id)} confirm="Excluir este arquivo? Compradores perderão acesso a ele." className="btn-ghost btn-sm text-red-300"><Trash2 className="size-3.5" /></ActionButton>
              </li>
            ))}
          </ul>
        )}
        <Uploader productId={productId} kind="file" accept=".stl,.3mf,.obj" multiple label="Envie arquivos STL, 3MF ou OBJ" hint="Até 200 MB por arquivo · entregues somente a compradores" icon={FileUp} />
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">Prévia 3D interativa (opcional)</h2>
        <p className="text-sm text-muted">Envie uma versão <b>simplificada</b> do STL: ela é pública e alimenta o visualizador 3D da página do produto. Não envie o arquivo final aqui.</p>
        {previewUrl ? (
          <div className="flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-2.5 text-sm">
            <Box className="size-4 text-accent" /><span className="flex-1 truncate">{previewUrl}</span>
            <ActionButton action={removePreviewAction.bind(null, productId)} confirm="Remover a prévia 3D?" className="btn-ghost btn-sm text-red-300"><Trash2 className="size-3.5" /></ActionButton>
          </div>
        ) : (
          <Uploader productId={productId} kind="preview" accept=".stl" label="Enviar STL de prévia" hint="Recomendado: até 5 MB" icon={Box} />
        )}
      </section>
    </div>
  );
}
