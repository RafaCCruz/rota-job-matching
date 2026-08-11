// Gera fixtures/resume-test.pdf com conteúdo textual para testar o parse.
// PDF gerado manualmente: uma página com um stream de texto decompressível (FlateDecode).
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixturePath = join(root, "fixtures", "resume-test.pdf");

// Stream com operadores reais de texto (BT/Tf/Td/Tj/ET) — pdf.js precisa deles
// para extrair texto; linhas soltas são tratadas como operadores inválidos.
const lines = [
  "Desenvolvedor Backend com 3 anos de experiencia em Node.js e PostgreSQL.",
  "Experiencia com APIs REST, Docker e testes automatizados.",
];
const content =
  "BT /F1 12 Tf 72 720 Td\n" +
  lines.map((l) => `(${l}) Tj\n0 -18 Td`).join("\n") +
  " ET";
const stream = deflateSync(content, { level: 9 });

const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
  `<< /Length ${stream.length} /Filter /FlateDecode >>\nstream\n${stream.toString("binary")}\nendstream`,
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
];

let pdf = "%PDF-1.4\n";
const offsets = [];
objects.forEach((body, i) => {
  offsets.push(pdf.length);
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
});
const xrefPos = pdf.length;
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
offsets.forEach((off) => {
  pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
});
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

mkdirSync(dirname(fixturePath), { recursive: true });
writeFileSync(fixturePath, Buffer.from(pdf, "latin1"));
console.log(`OK ${fixturePath} (${Buffer.from(pdf, "latin1").length} bytes)`);
