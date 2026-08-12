"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSavedJobs, SavedJob, SAVED_STATUSES, updateSavedStatusAction, updateNotesAction, removeSavedAction } from "@/lib/saved-actions";

function formatSalary(job: NonNullable<SavedJob["jobs"]>): string {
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

export default function FavoritesPage() {
  const router = useRouter();
  const [saved, setSaved] = useState<SavedJob[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);

  async function load() {
    setSaved(await getSavedJobs());
    setLoaded(true);
  }
  if (!loaded) void load();

  async function run(id: string, fn: () => Promise<void>) {
    setBusyId(id);
    setGlobalError(null);
    try {
      await fn();
      router.refresh();
      await load();
    } catch {
      setGlobalError("Falha ao atualizar. Tente novamente.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <h1 className="font-playfair text-3xl font-semibold italic text-[#0b1220]">Favoritos</h1>
      <p className="mt-1 text-sm text-gray-500">Acompanhe suas vagas salvas e o histórico de candidaturas.</p>

      {globalError ? <p className="mt-4 text-sm text-red-600">{globalError}</p> : null}

      {loaded && saved.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-400">
          Nenhuma vaga salva ainda. Salve vagas na página de Vagas para acompanhar aqui.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {saved.map((item) => (
            <div key={item.id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-playfair text-lg font-semibold italic text-[#0b1220]">{item.jobs?.title ?? "Vaga removida"}</h3>
                  <p className="mt-1 text-sm text-gray-600">
                    {item.jobs?.company ?? "Empresa não informada"}
                    {item.jobs?.location ? ` · ${item.jobs.location}` : ""}
                  </p>
                </div>
                {item.job_matches && item.job_matches.length > 0 ? (
                  <span className="rounded-full bg-[#0b1220] px-3 py-1 font-mono-brand text-xs font-medium text-[#c9932e]">
                    {item.job_matches[0].score}% match
                  </span>
                ) : null}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                {item.jobs?.work_type ? <span className="rounded-full bg-gray-100 px-2.5 py-0.5">{item.jobs.work_type}</span> : null}
                {item.jobs ? <span>{formatSalary(item.jobs)}</span> : null}
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
                  Status
                  <select
                    value={item.status}
                    onChange={(e) =>
                      run(item.id, async () => {
                        const r = await updateSavedStatusAction(item.id, e.target.value);
                        if (r.error) throw new Error(r.error);
                      })
                    }
                    className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-[#0b1220] outline-none focus:border-[#c9932e]"
                  >
                    {SAVED_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <div className="flex flex-col justify-end">
                  <a
                    href={item.jobs?.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`rounded-lg bg-[#0b1220] px-4 py-2 text-center text-sm font-medium text-white transition-colors hover:bg-[#1d2942] ${item.jobs ? "" : "pointer-events-none opacity-40"}`}
                  >
                    Ver vaga
                  </a>
                </div>
              </div>

              <label className="mt-4 flex flex-col gap-1 text-xs font-medium text-gray-600">
                Observações
                <textarea
                  id={`notes-${item.id}`}
                  defaultValue={item.notes ?? ""}
                  rows={3}
                  disabled={busyId === item.id}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-[#0b1220] outline-none focus:border-[#c9932e] disabled:opacity-50"
                />
              </label>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const notes = (document.getElementById(`notes-${item.id}`) as HTMLTextAreaElement | null)?.value ?? "";
                    void run(item.id, async () => {
                      const r = await updateNotesAction(item.id, notes);
                      if (r.error) throw new Error(r.error);
                    });
                  }}
                  disabled={busyId === item.id}
                  className="rounded-lg border border-[#c9932e] px-4 py-2 text-sm font-medium text-[#c9932e] transition-colors hover:bg-[#c9932e] hover:text-white disabled:opacity-50"
                >
                  Salvar observações
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void run(item.id, async () => {
                      const r = await removeSavedAction(item.id);
                      if (r.error) throw new Error(r.error);
                    })
                  }
                  disabled={busyId === item.id}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                >
                  Remover
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}