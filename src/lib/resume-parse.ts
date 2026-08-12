// Importa a lib em vez do main do pacote: o index.js do pdf-parse roda um teste
// embutido (lê ./test/data/05-versions-space.pdf) quando module.parent é falso —
// que é sempre no bundle serverless do Vercel, travando o parse/upload.
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import mammoth from "mammoth";

export async function parseResumeFile(buffer: Buffer, mimeType: string): Promise<string> {
  if (mimeType === "application/pdf") {
    const result = await pdfParse(buffer);
    return result.text;
  }
  if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }
  throw new Error("Formato não suportado. Envie PDF ou DOCX.");
}
