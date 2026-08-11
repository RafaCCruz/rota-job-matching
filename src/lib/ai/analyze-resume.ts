import { groqJson, GROQ_MODEL } from "./groq";
import { SYSTEM_ANALYZE, PROMPT_ANALYZE } from "./prompts";

export interface AtsBreakdown { keywords: number; structure: number; experience: number; technical_skills: number; clarity: number; role_compatibility: number; }
export interface AnalysisResult {
  structured_profile: { formation: string[]; experiences: string[]; level: string; technical_skills: string[]; soft_skills: string[]; languages: string[]; projects: string[]; certifications: string[]; areas: string[] };
  ats_score: number;
  ats_breakdown: AtsBreakdown;
  strengths: string[];
  weaknesses: string[];
  missing_info: string[];
  ats_problems: string[];
  keywords: string[];
}

function clampScore(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : fallback;
}

export async function analyzeResumeWithGroq(text: string): Promise<AnalysisResult> {
  const raw = await groqJson(PROMPT_ANALYZE(text), SYSTEM_ANALYZE);
  const sp = raw.structured_profile ?? {};
  const bd = raw.ats_breakdown ?? {};
  return {
    structured_profile: {
      formation: Array.isArray(sp.formation) ? sp.formation : [],
      experiences: Array.isArray(sp.experiences) ? sp.experiences : [],
      level: typeof sp.level === "string" ? sp.level : "",
      technical_skills: Array.isArray(sp.technical_skills) ? sp.technical_skills : [],
      soft_skills: Array.isArray(sp.soft_skills) ? sp.soft_skills : [],
      languages: Array.isArray(sp.languages) ? sp.languages : [],
      projects: Array.isArray(sp.projects) ? sp.projects : [],
      certifications: Array.isArray(sp.certifications) ? sp.certifications : [],
      areas: Array.isArray(sp.areas) ? sp.areas : [],
    },
    ats_score: clampScore(raw.ats_score),
    ats_breakdown: {
      keywords: clampScore(bd.keywords), structure: clampScore(bd.structure), experience: clampScore(bd.experience),
      technical_skills: clampScore(bd.technical_skills), clarity: clampScore(bd.clarity), role_compatibility: clampScore(bd.role_compatibility),
    },
    strengths: Array.isArray(raw.strengths) ? raw.strengths : [],
    weaknesses: Array.isArray(raw.weaknesses) ? raw.weaknesses : [],
    missing_info: Array.isArray(raw.missing_info) ? raw.missing_info : [],
    ats_problems: Array.isArray(raw.ats_problems) ? raw.ats_problems : [],
    keywords: Array.isArray(raw.keywords) ? raw.keywords : [],
  };
}
