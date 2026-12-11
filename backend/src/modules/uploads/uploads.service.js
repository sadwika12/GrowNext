import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AppError } from "../../utils/AppError.js";

// Files live in backend/uploads/resumes. Names are random, so a file cannot be guessed from a user id.
export const RESUME_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../uploads/resumes");
export const MAX_RESUME_BYTES = 3 * 1024 * 1024;
export const RESUME_NAME = /^[a-f0-9]{32}\.(pdf|docx)$/;

export const PDF_TYPE = "application/pdf";
export const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

// Do not trust the Content-Type header alone: check the first bytes of the file as well.
function detectKind(buffer) {
  if (buffer.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) return "docx"; // zip container
  return null;
}

export async function saveResume(buffer, contentType) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AppError(400, "Choose a PDF or DOCX file to upload");
  }
  const kind = detectKind(buffer);
  const typeMatches = (kind === "pdf" && contentType === PDF_TYPE) || (kind === "docx" && contentType === DOCX_TYPE);
  if (!kind || !typeMatches) {
    throw new AppError(400, "Only PDF and DOCX files are accepted");
  }
  await mkdir(RESUME_DIR, { recursive: true });
  const name = `${randomBytes(16).toString("hex")}.${kind}`;
  await writeFile(path.join(RESUME_DIR, name), buffer);
  return `/api/uploads/resumes/${name}`;
}







