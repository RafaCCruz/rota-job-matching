import { groqJson } from "./groq";
import type { AnalysisResult } from "./analyze-resume";

export interface MatchResult {
  score: number;
  breakdown: { conhecimentos: number; experiencia: number; formacao: number; nivel: number; localizacao: number; requisitos: number };
  has_skills: string[];
  missing_skills: string[];
  suggestions: { text: string; impact: string }[];
}

const SYSTEM_MATCH = `Você é um especialista em recrutamento. Calcule a compatibilidade entre um perfil de candidato e uma vaga de emprego, para QUALQUER área. Use apenas o que está no perfil — NUNCA assuma competências que não aparecem. Retorne JSON válido.`;

const PROMPT_MATCH = (profile: AnalysisResult["structured_profile"], job: { title: string; description: string; location?: string; work_type?: string }) => `
PERFIL DO CANDIDATO:
${JSON.stringify(profile)}

VAGA:
Título: ${job.title}
Local: ${job.location ?? "não informado"}
Modalidade: ${job.work_type ?? "não informado"}
Descrição: ${(job.description ?? "").slice(0, 8000)}

Retorne JSON com exatamente:
- score: 0-100
- breakdown: { conhecimentos, experiencia, formacao, nivel, localizacao, requisitos } (cada 0-100)
- has_skills: string[] (requisitos da vaga que o candidato possui)
- missing_skills: string[] (requisitos da vaga não identificados no perfil)
- suggestions: [{ text: string, impact: string }] (melhorias com impacto estimado, ex.: "+5%")
`;

export async function matchJobWithGroq(profile: AnalysisResult["structured_profile"], job: { title: string; description: string; location?: string; work_type?: string }): Promise<MatchResult> {
  const raw = await groqJson(PROMPT_MATCH(profile, job), SYSTEM_MATCH);
  const clamp = (v: unknown, f = 0) => { const n = Number(v); return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : f; };
  const bd = raw.breakdown ?? {};
  return {
    score: clamp(raw.score),
    breakdown: {
      conhecimentos: clamp(bd.conhecimentos), experiencia: clamp(bd.experiencia), formacao: clamp(bd.formacao),
      nivel: clamp(bd.nivel), localizacao: clamp(bd.localizacao), requisitos: clamp(bd.requisitos),
    },
    has_skills: Array.isArray(raw.has_skills) ? raw.has_skills : [],
    missing_skills: Array.isArray(raw.missing_skills) ? raw.missing_skills : [],
    suggestions: Array.isArray(raw.suggestions) ? raw.suggestions.filter((s: unknown) => !!s && typeof (s as { text?: unknown }).text === "string") : [],
  };
}
