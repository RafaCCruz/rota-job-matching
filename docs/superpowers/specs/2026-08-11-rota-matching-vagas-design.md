# Rota — Plataforma Inteligente de Busca e Matching de Vagas

Data: 2026-08-11 · Status: aprovado · Escopo: Fase 1 (MVP)

## 1. Objetivo

Plataforma web onde o usuário anexa seu currículo (PDF/DOCX) e recebe vagas compatíveis com seu perfil, com score de compatibilidade calculado por IA. Genérica para qualquer área/cargo — nenhuma categoria fixa no código; tudo é extraído dinamicamente do currículo e da vaga.

Custo zero: apenas free tiers permanentes (Vercel, Supabase, Groq, Adzuna, Resend). Alternativas pagas são mencionadas como "upgrade futuro" em comentários.

## 2. Arquitetura

- **App único Next.js 15 (App Router) + TypeScript + Tailwind CSS** na Vercel free tier.
- **Supabase free tier**: Auth (email/senha), Postgres com RLS, Storage (currículos).
- **Groq** (Llama): análise de currículo, matching, geração de texto. Chamado apenas em server side (Server Actions / Route Handlers).
- **Adzuna API** (free tier): busca de vagas.
- **Resend free tier**: e-mails transacionais (confirmação, recuperação de senha — pode ser nativo do Supabase Auth; opcional no MVP).
- **Vercel Cron**: busca periódica de novas vagas (configurável, frequência conservadora para respeitar free tiers).
- Um único repo GitHub; `git push` → deploy automático na Vercel.
- Backend Python/FastAPI **não usado** (complexidade desnecessária no MVP; anotado como upgrade futuro no design).

## 3. Banco de dados (Supabase Postgres + RLS)

Todas as tabelas têm RLS habilitada: usuário só lê/escreve as próprias linhas (`auth.uid()`).

- `profiles` — nome, localização, cargo desejado, área/setor, nível profissional, pretensão salarial, tipo de trabalho (remoto/híbrido/presencial; CLT/PJ/estágio/freelancer).
- `resumes` — user_id, nome do arquivo, caminho no Storage, texto extraído, status (pendente/processando/concluído/erro), criado_at.
- `resume_analyses` — resultado da IA sobre o currículo: JSON estruturado (formação, experiências, competências, soft skills, idiomas, nível, áreas de atuação), score ATS geral + breakdown (palavras-chave, estrutura, experiência, competências, clareza, compatibilidade com cargo), pontos fortes/fracos, informações ausentes, problemas ATS, palavras-chave relevantes.
- `jobs` — vagas da Adzuna, deduplicadas por `source + external_id`: cargo, empresa, localização, modalidade, salário (min/max, moeda), data de publicação, requisitos (texto bruto), link original, fonte.
- `job_matches` — user_id + job_id único: score 0-100, breakdown JSON (conhecimentos, experiência, formação, nível, localização, requisitos obrigatórios), "você possui" / "você não possui", sugestões de melhoria, impacto estimado, criado_at.
- `saved_jobs` — user_id + job_id único: status (nova, visualizada, salva, interessado, candidatura enviada, entrevista, avançou, rejeitado, contratado), observações, criado_at, atualizado_at.

Índices: `jobs.source+external_id` (unique), `job_matches.user_id+job_id` (unique), `saved_jobs.user_id+job_id` (unique), FKs com cascade.

## 4. IA (Groq) e Matching

### Análise de currículo (1 chamada Groq por análise)

Prompt genérico (sem área fixa). Extração em JSON estruturado:

- Formação, experiências (cargo, período, descrição), nível profissional, competências técnicas (dinâmicas por área), soft skills, idiomas, projetos, certificações, áreas de atuação.
- Pontos fortes, pontos fracos, informações ausentes, competências a melhorar, palavras-chave importantes, problemas ATS.
- Score ATS 0-100 com breakdown e explicação de como melhorar.

Armazenado em `resume_analyses`. Re-análise apenas quando o currículo é substituído.

### Matching por vaga (1 chamada Groq por par currículo+vaga, cacheado)

- Input: perfil estruturado (análise) + texto da vaga.
- Output: score 0-100 + breakdown (conhecimentos técnicos, experiência, formação, nível, localização, requisitos obrigatórios) + explicação do score + "você possui" (lista) + "você não possui/não identificado" (lista) + sugestões ordenadas com impacto estimado (+X%).
- Modelo recebe instrução de não inventar qualificações que não estão no currículo.
- Recalcular apenas quando: análise do currículo muda, vaga nova, ou pedido explícito (botão "recalcular"). Nenhuma chamada duplicada.

### Tratamento de erros

- Groq/Adzuna indisponível: mensagem amigável, não quebra a página; estado retry explícito.
- Timeouts e rate limits: retry com backoff curto (1 tentativa), limite por usuário/dia conservador.

## 5. Telas (Fase 1)

Todas seguem o design system da seção 25 do txt (navy + brass/gold, Playfair Display itálico para títulos de destaque, Inter para corpo, IBM Plex Mono para badges de score, hero com spotlight).

1. **Home** — hero com spotlight (máscara circular suave seguindo o cursor revelando BG_IMAGE_2 sobre BG_IMAGE_1), navegação fixa (Vagas, Currículo, Dashboard, Criar Conta), CTA "Começar Busca" → auth, animações de carregamento (heroReveal/heroFadeUp/heroZoom), responsivo (100dvh, mobile menu). Imagens base: buscar 2 imagens gratuitas (Unsplash/Pexels) com a mesma composição (mapa/trilha, dark navy), uma "sem rota" e uma "com rota em brass".
2. **Auth** — cadastro (email/senha), login, confirmação de e-mail (Supabase Auth), recuperação de senha, logout, proteção de rotas (middleware/redirect).
3. **Dashboard** — visão geral: estado do currículo, score ATS, primeiras vagas com match, atalhos.
4. **Currículo** — upload (PDF/DOCX, validação de tipo e tamanho ≤ 5MB), substituir, excluir, status de análise, perfil extraído (campos editáveis pelo usuário: formação, experiências, competências, etc.), score ATS detalhado com explicação, palavras-chave relevantes, pontos fortes/fracos.
5. **Vagas** — lista com score de compatibilidade, pot. avanço (básico na Fase 1), breakdown, "VOCÊ POSSUI" / "VOCÊ NÃO POSSUI", sugestões de melhoria, ações [VER VAGA] (link externo), [SALVAR], [MARCAR COMO CANDIDATURA], filtros básicos (cargo, localização, modalidade). Dedup: vaga já vista/salva não reaparece no topo.
6. **Favoritos/Histórico** — lista de vagas salvas com status atualizável (nova → ... → contratado), observações, remover.

## 6. Segurança e privacidade

- Auth: Supabase Auth (senha com hash por padrão). Sessão gerenciada pelo Supabase.
- RLS em todas as tabelas; políticas por `auth.uid()`.
- Arquivos no Storage com caminho por usuário e políticas de acesso restritas (somente o dono).
- Chaves (GROQ_API_KEY, ADZUNA_APP_ID/KEY, SUPABASE_URL/SERVICE_ROLE) apenas como env vars no Vercel, nunca no client.
- Rate limiting básico nas rotas sensíveis (re-upload, busca).
- Exclusão de conta e currículos a pedido do usuário (botão + cleanup).
- Página de privacidade + termo de consentimento LGPD (texto estático inicial).
- Deletar dados: endpoint/action que remove arquivos e linhas do usuário.

## 7. Fontes de vagas (MVP)

- **Adzuna API** free tier (1.000 buscas/dia) como única fonte no MVP; país padrão Brasil (`br`), extensível via env.
- Respeitar termos; sem scraping no MVP (RSS e scraping ético anotados como upgrade futuro).

## 8. Testes

- Auto-check do parse de currículo + extração IA: fixture (PDF/DOCX de teste) → assert em JSON de saída (campos obrigatórios presentes, score numérico 0-100).
- Lint (ESLint) + `next build` no fluxo de deploy (fail → não publica).
- Smoke test manual das rotas principais antes de marcar a entrega como completa.

## 9. Deploy e infraestrutura

- Repo GitHub: criar via `gh repo create` (conta RafaCCruz). Nome: `rota-job-matching` (ajustável).
- Vercel: conectar repo via `vercel link` + `vercel env` (chaves como secrets; usuário fornece via variáveis de ambiente locais).
- Supabase: projeto via CLI (`supabase init`, link, migrations) ou painel; migrations versionadas em `supabase/migrations/`.
- Deploy: push → Vercel builds automaticamente. Primeiro deploy após Fase 1 completa.
- Cron: `vercel.json` com schedule (busca diária de vagas para usuários ativos).

## 10. Fora do escopo (Fases 2-5, upgrades futuros)

Adaptação de currículo por vaga, geração PDF/DOCX, filtros avançados (distância, salário, etc.), dashboard com gráficos/insights, aprendizado com histórico de candidaturas, probabilidade de avanço avançada, recomendações de aprendizado, alertas (email/push/Telegram), login Google/GitHub, scraping/RSS como fontes extras, cover letter, simulação de entrevista, kanban, exportação CSV/PDF, extensão de navegador, backend Python separado.
