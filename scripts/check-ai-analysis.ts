import { analyzeResumeWithGroq } from "../src/lib/ai/analyze-resume";

const FIXTURE = `João Silva
Desenvolvedor Backend
3 anos de experiência em Node.js, PostgreSQL e Docker. Bacharelado em Ciência da Computação.
Inglês intermediário. Projeto: API de pagamentos com NestJS. Certificação: AWS Cloud Practitioner.`;

async function main() {
  const result = await analyzeResumeWithGroq(FIXTURE);
  const checks = [
    result.ats_score >= 0 && result.ats_score <= 100,
    Array.isArray(result.structured_profile.technical_skills) && result.structured_profile.technical_skills.length > 0,
    Array.isArray(result.structured_profile.experiences) && result.structured_profile.experiences.length > 0,
    result.ats_breakdown.keywords >= 0 && result.ats_breakdown.keywords <= 100,
    Array.isArray(result.keywords) && result.keywords.length > 0,
  ];
  if (checks.every(Boolean)) { console.log("PASS: análise IA válida", result.ats_score); process.exitCode = 0; return; }
  console.error("FAIL: análise IA inválida", JSON.stringify(result, null, 2)); process.exitCode = 1; return;
}
main();
