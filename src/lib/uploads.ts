/** Arquivos enviados (desenhos, plantas, fotos do cliente). Ficam numa pasta do servidor, fora do banco. */
import "server-only";
import { randomBytes } from "node:crypto";
import { copyFile, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const ALLOWED = /\.(png|jpe?g|gif|webp|heic|svg|pdf|dxf|dwg|cdr|ai|eps|stl|3mf|zip|txt|doc|docx|xls|xlsx)$/i;

export function uploadDir() {
  return process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
}

export function allowedFile(name: string) {
  return ALLOWED.test(name);
}

export async function saveUpload(file: File) {
  const ext = path.extname(file.name).toLowerCase().replace(/[^.a-z0-9]/g, "");
  const stored = `${Date.now()}-${randomBytes(8).toString("hex")}${ext}`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(uploadDir(), stored), Buffer.from(await file.arrayBuffer()));
  return stored;
}

/** O nome guardado é sempre gerado pelo sistema; ainda assim, bloqueia qualquer caminho. */
function safePath(stored: string) {
  if (!/^[\w.-]+$/.test(stored)) throw new Error("nome inválido");
  return path.join(uploadDir(), stored);
}

export const readUpload = (stored: string) => readFile(safePath(stored));
export const removeUpload = (stored: string) => unlink(safePath(stored)).catch(() => undefined);

export const isImage = (mime: string) => /^image\/(png|jpe?g|gif|webp)$/.test(mime);

/** Cópia independente de um arquivo já guardado (ex.: anexo do pedido do site que vira anexo do orçamento). */
export async function copyUpload(stored: string) {
  const ext = path.extname(stored).toLowerCase().replace(/[^.a-z0-9]/g, "");
  const copy = `${Date.now()}-${randomBytes(8).toString("hex")}${ext}`;
  await copyFile(safePath(stored), path.join(uploadDir(), copy));
  return copy;
}
