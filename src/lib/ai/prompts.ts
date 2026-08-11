export const SYSTEM_ANALYZE = `Você é um especialista em análise de currículos para QUALQUER área profissional. Extraia informações estruturadas do currículo e calcule um score ATS (0-100). Seja rigoroso: NUNCA invente experiências, competências ou qualificações que não estejam no texto. Responda apenas JSON válido.`;

export const PROMPT_ANALYZE = (text: string) => `Analise o currículo abaixo (qualquer área). Retorne JSON com exatamente estas chaves:
- structured_profile: { formation, experiences[], level, technical_skills[], soft_skills[], languages[], projects[], certifications[], areas[] }
- ats_score: número 0-100
- ats_breakdown: { keywords, structure, experience, technical_skills, clarity, role_compatibility } (cada 0-100)
- strengths: string[]
- weaknesses: string[]
- missing_info: string[]
- ats_problems: string[]
- keywords: string[] (palavras-chave relevantes para a área identificada)

CURRÍCULO:
${text.slice(0, 20000)}`;
