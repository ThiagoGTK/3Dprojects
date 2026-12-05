/**
 * Camada de armazenamento de arquivos com dois "drivers":
 *
 *  - local: grava em ./storage/private (arquivos 3D) e ./storage/public (imagens).
 *           As imagens são servidas pela rota /media/[...path].
 *  - s3:    qualquer storage compatível com S3 — inclusive o Supabase Storage
 *           (endpoint .../storage/v1/s3). O bucket privado NUNCA é público:
 *           o download usa URL assinada válida por 60 segundos.
 */
import "server-only";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { GetObjectCommand, PutObjectCommand, DeleteObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

type Visibility = "private" | "public";
const driver = () => (process.env.STORAGE_DRIVER === "s3" ? "s3" : "local");
const LOCAL_ROOT = path.join(process.cwd(), "storage");

let s3: S3Client | null = null;
function client() {
  s3 ??= new S3Client({
    endpoint: process.env.S3_ENDPOINT,
    region: process.env.S3_REGION ?? "us-east-1",
    forcePathStyle: true, // necessário para Supabase/MinIO
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "", secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "" },
  });
  return s3;
}
const bucket = (v: Visibility) => (v === "private" ? process.env.S3_BUCKET_PRIVATE! : process.env.S3_BUCKET_PUBLIC!);

/** Impede "path traversal" (ex.: ../../etc/passwd) em chaves de arquivo. */
function safeLocalPath(v: Visibility, key: string) {
  const base = path.join(LOCAL_ROOT, v);
  const full = path.resolve(base, key);
  if (!full.startsWith(base + path.sep)) throw new Error("Caminho inválido");
  return full;
}

export async function putObject(v: Visibility, key: string, data: Buffer, contentType: string) {
  if (driver() === "s3") {
    await client().send(new PutObjectCommand({ Bucket: bucket(v), Key: key, Body: data, ContentType: contentType }));
    return;
  }
  const file = safeLocalPath(v, key);
  await fs.promises.mkdir(path.dirname(file), { recursive: true });
  await fs.promises.writeFile(file, data);
}

export async function deleteObject(v: Visibility, key: string) {
  try {
    if (driver() === "s3") await client().send(new DeleteObjectCommand({ Bucket: bucket(v), Key: key }));
    else await fs.promises.unlink(safeLocalPath(v, key));
  } catch {
    /* arquivo já removido: ignorar */
  }
}

/** URL pública de uma imagem. */
export function publicUrl(key: string) {
  if (driver() === "s3") return `${process.env.S3_PUBLIC_URL!.replace(/\/$/, "")}/${key}`;
  return `/media/${key}`;
}

/** Lê um arquivo público local (usado pela rota /media). */
export async function readLocalPublic(key: string) {
  const file = safeLocalPath("public", key);
  return fs.promises.readFile(file);
}

/**
 * Entrega um arquivo PRIVADO para download.
 * - s3: devolve { redirect } com URL assinada de curta duração.
 * - local: devolve { stream } para a rota enviar ao navegador.
 */
export async function getPrivateDownload(key: string, filename: string): Promise<{ redirect: string } | { stream: ReadableStream; size: number }> {
  if (driver() === "s3") {
    const url = await getSignedUrl(
      client(),
      new GetObjectCommand({ Bucket: bucket("private"), Key: key, ResponseContentDisposition: `attachment; filename="${filename}"` }),
      { expiresIn: 60 },
    );
    return { redirect: url };
  }
  const file = safeLocalPath("private", key);
  const stat = await fs.promises.stat(file);
  return { stream: Readable.toWeb(fs.createReadStream(file)) as ReadableStream, size: stat.size };
}
