import { matchJobWithGroq } from "../src/lib/ai/match-job";
const profile = { formation: ["Bacharelado em Ciência da Computação"], experiences: ["3 anos como Desenvolvedor Backend"], level: "Pleno", technical_skills: ["Node.js", "PostgreSQL", "Docker"], soft_skills: [], languages: [], projects: [], certifications: [], areas: ["Tecnologia"] };
const job = { title: "Desenvolvedor Backend", description: "Requisitos: Node.js, PostgreSQL, Docker, NestJS. Experiência com APIs REST.", location: "Remoto", work_type: "CLT" };
async function main() {
  const r = await matchJobWithGroq(profile, job);
  const checks = [
    r.score >= 0 && r.score <= 100,
    Object.keys(r.breakdown).length === 6,
    Array.isArray(r.has_skills) && r.has_skills.length > 0,
    Array.isArray(r.missing_skills),
    Array.isArray(r.suggestions),
  ];
  if (checks.every(Boolean)) { console.log("PASS: match válido", r.score, JSON.stringify(r.has_skills)); process.exit(0); }
  console.error("FAIL: match inválido", JSON.stringify(r, null, 2)); process.exit(1);
}
main();
