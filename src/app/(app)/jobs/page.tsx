"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchAndStoreJobsAction, getUserJobs, JobWithMatch } from "@/lib/jobs/actions";
import { saveJobAction, markAppliedAction } from "@/lib/saved-actions";

function formatSalary(job: JobWithMatch): string {
  const { salary_min, salary_max, currency } = job;
  if (salary_min == null && salary_max == null) return "Salário não informado";
  const usd = currency === "USD" ? "US$" : "R$";
  const fmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
  if (salary_min != null && salary_max != null) {
    if (salary_min === salary_max) return `${usd} ${fmt.format(salary_min)}`;
    return `${usd} ${fmt.format(salary_min)} – ${fmt.format(salary_max)}`;
  }
  const value = salary_min ?? salary_max;
  return value != null ? `${usd} ${fmt.format(value)}` : "Salário não informado";
}

function formatPublishedAt(publishedAt: string | null): string {
  if (!publishedAt) return "";
  const days = Math.floor((Date.now() - new Date(publishedAt).getTime()) / 86_400_000);
  if (days <= 0) return "Hoje";
  if (days === 1) return "Ontem";
  return `há ${days} dias`;
}

function ScoreBadge({ job }: { job: JobWithMatch }) {
  const match = job.job_matches && job.job_matches.length > 0 ? job.job_matches[0] : null;
  if (!match) {
    return <span className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 font-mono-brand text-xs text-gray-400">Sem score ainda</span>;
  }
  return (
    <span className="rounded-full bg-[#0b1220] px-3 py-1 font-mono-brand text-xs font-medium text-[#c9932e]">
      {match.score}% match
    </span>
  );
}

const BREAKDOWN_LABELS: Record<string, string> = {
  conhecimentos: "Conhecimentos",
  experiencia: "Experiência",
  formacao: "Formação",
  nivel: "Nível",
  localizacao: "Localização",
  requisitos: "Requisitos",
};

function MatchDetails({ job }: { job: JobWithMatch }) {
  const [open, setOpen] = useState(false);
  const match = job.job_matches && job.job_matches.length > 0 ? job.job_matches[0] : null;
  if (!match) return null;
  const breakdown = (match.breakdown ?? {}) as Record<string, number>;
  return (
    <div className="mt-3 border-t border-gray-100 pt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-xs font-medium text-[#0b1220] underline-offset-2 hover:underline"
      >
        {open ? "Ocultar detalhes" : "Ver detalhes do match"}
      </button>
      {open ? (
        <div className="mt-3 space-y-3 text-sm">
          <div>
            <p className="text-xs font-medium text-gray-500">Pontuação por critério</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(BREAKDOWN_LABELS).map(([key, label]) => (
                <div key={key} className="rounded-lg border border-gray-200 px-3 py-2">
                  <p className="text-xs text-gray-500">{label}</p>
                  <p className="font-mono-brand text-sm text-[#0b1220]">{breakdown[key] ?? 0}/100</p>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-green-100 bg-green-50 px-3 py-2">
              <p className="text-xs font-medium text-green-700">VOCÊ POSSUI</p>
              {match.has_skills.length > 0 ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {match.has_skills.map((s) => (
                    <span key={s} className="rounded-full bg-white px-2.5 py-0.5 text-xs text-green-700">{s}</span>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-xs text-green-600">Nenhum requisito identificado como atendido.</p>
              )}
            </div>
            <div className="rounded-lg border border-amber-100 bg-amber-50 px-3 py-2">
              <p className="text-xs font-medium text-amber-700">VOCÊ NÃO POSSUI / NÃO FOI IDENTIFICADO</p>
              {match.missing_skills.length > 0 ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {match.missing_skills.map((s) => (
                    <span key={s} className="rounded-full bg-white px-2.5 py-0.5 text-xs text-amber-700">{s}</span>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-xs text-amber-600">Nenhuma lacuna relevante identificada.</p>
              )}
            </div>
          </div>
          {Array.isArray(match.suggestions) && match.suggestions.length > 0 ? (
            <div>
              <p className="text-xs font-medium text-gray-500">Sugestões para aumentar o score</p>
              <ul className="mt-2 space-y-1.5">
                {match.suggestions.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                    <span className="mt-0.5 font-mono-brand text-xs text-[#c9932e]">{s.impact}</span>
                    <span>{s.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function JobRow({ job, onScore }: { job: JobWithMatch; onScore: (jobId: string) => Promise<string | null> }) {
  const router = useRouter();
  const match = job.job_matches && job.job_matches.length > 0 ? job.job_matches[0] : null;
  const missingSkills = match?.missing_skills ?? [];
  const savedStatus = job.saved_jobs && job.saved_jobs.length > 0 ? job.saved_jobs[0].status : null;
  const [scoring, setScoring] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [savedError, setSavedError] = useState<string | null>(null);

  async function handleScore() {
    setScoring(true);
    setMatchError(null);
    const err = await onScore(job.id);
    if (err) setMatchError(err);
    setScoring(false);
  }

  async function handleSaved(action: (jobId: string) => Promise<{ ok?: boolean; error?: string }>) {
    setSavedError(null);
    const r = await action(job.id);
    if (r.error) setSavedError(r.error);
    else router.refresh();
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-playfair text-lg font-semibold italic text-[#0b1220]">{job.title}</h3>
          <p className="mt-1 text-sm text-gray-600">
            {job.company ?? "Empresa não informada"}
            {job.location ? ` · ${job.location}` : ""}
          </p>
        </div>
        <ScoreBadge job={job} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-500">
        {job.work_type ? <span className="rounded-full bg-gray-100 px-2.5 py-0.5">{job.work_type}</span> : null}
        <span>{formatSalary(job)}</span>
        {formatPublishedAt(job.published_at) ? (
          <span className="text-gray-400">· {formatPublishedAt(job.published_at)}</span>
        ) : null}
        {missingSkills.length > 0 ? (
          <span className="text-gray-400">· faltam {missingSkills.length} {missingSkills.length > 1 ? "habilidades" : "habilidade"}</span>
        ) : null}
      </div>
      {job.description ? (
        <p className="mt-3 line-clamp-2 max-h-10 overflow-hidden text-sm text-gray-500">{job.description}</p>
      ) : null}
      <div className="mt-4 flex items-center gap-2">
        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-[#0b1220] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1d2942]"
        >
          Ver vaga
        </a>
        {!match ? (
          <button
            type="button"
            onClick={handleScore}
            disabled={scoring}
            className="rounded-lg border border-[#c9932e] px-4 py-2 text-sm font-medium text-[#c9932e] transition-colors hover:bg-[#c9932e] hover:text-white disabled:opacity-50"
          >
            {scoring ? "Calculando..." : "Calcular score"}
          </button>
        ) : null}
        {savedStatus ? (
          <button
            type="button"
            disabled
            className="cursor-not-allowed rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm font-medium text-green-700"
          >
            Salva ✓
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleSaved(saveJobAction)}
            disabled={savedStatus !== null}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:border-[#c9932e] hover:text-[#c9932e] disabled:opacity-50"
          >
            Salvar
          </button>
        )}
        {savedStatus === "candidatura enviada" ? (
          <button
            type="button"
            disabled
            className="cursor-not-allowed rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm font-medium text-green-700"
          >
            Candidatura enviada ✓
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleSaved(markAppliedAction)}
            disabled={savedStatus !== null}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:border-[#c9932e] hover:text-[#c9932e] disabled:opacity-50"
          >
            Marcar como candidatura
          </button>
        )}
      </div>
      {matchError ? <p className="mt-3 text-sm text-red-600">{matchError}</p> : null}
      {savedError ? <p className="mt-3 text-sm text-red-600">{savedError}</p> : null}
      <MatchDetails job={job} />
    </div>
  );
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<JobWithMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearching(true);
    setMessage(null);
    setError(null);
    const formData = new FormData(event.currentTarget);
    try {
      const result = await fetchAndStoreJobsAction(formData);
      if (!result.ok) {
        setError(result.error ?? "Erro ao buscar vagas.");
      } else {
        setMessage(`${result.count} vaga${result.count === 1 ? "" : "s"} encontrada${result.count === 1 ? "" : "s"}`);
        setJobs(await getUserJobs());
      }
    } catch {
      setError("Erro ao buscar vagas. Tente novamente.");
    } finally {
      setSearching(false);
    }
  }

  // Chama POST /api/match e troca o match da linha no estado local (sem refetch).
  async function handleScore(jobId: string): Promise<string | null> {
    let res: Response;
    try {
      res = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
    } catch {
      return "Falha na conexão. Verifique sua internet e tente novamente.";
    }
    const body = await res.json().catch(() => null);
    if (res.status === 400) {
      return "Nenhum currículo analisado ainda — envie seu currículo no Dashboard primeiro.";
    }
    if (res.status === 401) {
      return "Sessão expirada. Entre novamente para calcular o score.";
    }
    if (res.status === 404) {
      return "Vaga não encontrada. Recarregue a lista.";
    }
    if (!res.ok || !body?.match) {
      return "Falha no matching. Tente novamente em instantes.";
    }
    setJobs((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, job_matches: [{ ...body.match }] } : j))
    );
    return null;
  }

  return (
    <div>
      <h1 className="font-playfair text-3xl font-semibold italic text-[#0b1220]">Vagas</h1>
      <p className="mt-1 text-sm text-gray-500">Busque oportunidades e calcule seu score de aderência por vaga.</p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
          Cargo
          <input
            type="text"
            name="what"
            placeholder="Ex: desenvolvedor, designer"
            className="w-56 rounded-lg border border-gray-300 px-3 py-2 text-sm text-[#0b1220] outline-none focus:border-[#c9932e]"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
          Cidade
          <input
            type="text"
            name="where"
            placeholder="Ex: São Paulo, remoto"
            className="w-44 rounded-lg border border-gray-300 px-3 py-2 text-sm text-[#0b1220] outline-none focus:border-[#c9932e]"
          />
        </label>
        <button
          type="submit"
          disabled={searching}
          className="rounded-lg bg-[#c9932e] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#b07d22] disabled:opacity-50"
        >
          {searching ? "Buscando..." : "Buscar vagas"}
        </button>
      </form>

      {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
      {message ? <p className="mt-4 text-sm font-medium text-[#c9932e]">{message}</p> : null}

      <div className="mt-6 space-y-4">
        {jobs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-400">
            Nenhuma vaga ainda. Busque cargo e cidade para começar.
          </div>
        ) : (
          jobs.map((job) => <JobRow key={job.id} job={job} onScore={handleScore} />)
        )}
      </div>
    </div>
  );
}
