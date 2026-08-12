import Link from "next/link";
import DashboardUpload from "./upload";
import { getDashboardData } from "@/lib/dashboard-data";

const CARD_ITEMS = [
  { key: "saved", label: "Vagas salvas", body: "no funil", nav: "/favorites" },
  { key: "applied", label: "Candidaturas", body: "enviadas", nav: "/favorites" },
  { key: "interviews", label: "Entrevistas", body: "em andamento", nav: "/favorites" },
  { key: "hired", label: "Contratações", body: "finalizadas", nav: "/favorites" },
] as const;

function StatusPill({ status }: { status: string }) {
  const green = ["entrevista", "avancou", "contratado"];
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-medium ${green.includes(status) ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600"}`}>
      {status}
    </span>
  );
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  return (
    <div className="space-y-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-playfair text-3xl font-semibold italic text-[#0b1220]">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-600">
            {data?.profile?.full_name
              ? `Olá, ${data.profile.full_name.split(" ")[0]}! Acompanhe seu processo de busca de vagas.`
              : "Visão geral do seu currículo, score e vagas salvas."}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          {data?.latestAnalysis?.ats_score != null
            ? <>
                <span>Score ATS do currículo</span>
                <span className="rounded-full bg-[#0b1220] px-4 py-1.5 font-mono-brand text-lg font-medium text-[#c9932e]">{data.latestAnalysis.ats_score}</span>
              </>
            : null}
        </div>
      </div>

      {!data ? (
        <p className="text-sm text-gray-500">Não foi possível carregar os dados. Entre novamente.</p>
      ) : (
        <>
          <div className="rounded-2xl bg-[#0b1220] p-6 sm:p-8">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {CARD_ITEMS.map((c) => (
                <Link href={c.nav} key={c.key} className="rounded-xl bg-white/5 px-5 py-4 transition-colors hover:bg-white/10">
                  <p className="text-xs uppercase tracking-wide text-gray-400">{c.label}</p>
                  <p className="mt-1 font-mono-brand text-3xl font-medium text-[#c9932e]">{data.counts[c.key]}</p>
                  <p className="mt-1 text-xs text-gray-400">{c.body}</p>
                </Link>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <Link href="/vagas" className="rounded-full bg-[#c9932e] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#b07d22]">
                Buscar vagas
              </Link>
              <Link href="/favorites" className="rounded-full border border-white/30 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10">
                Ver favoritos
              </Link>
            </div>
          </div>

          {data.avgMatchScore != null ? (
            <div className="rounded-xl border border-gray-200 bg-white px-6 py-4 shadow-sm">
              <p className="text-sm text-gray-600">Score médio de match das suas vagas avaliadas</p>
              <p className="mt-0.5 font-mono-brand text-2xl font-medium text-[#0b1220]">{data.avgMatchScore}%</p>
            </div>
          ) : null}

          <section>
            <h2 className="mb-4 text-lg font-semibold text-[#0b1220]">Últimas vagas salvas</h2>
            {data.recentJobs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-400">
                Nenhuma vaga salva ainda. Use a busca de vagas para encontrar oportunidades e acompanhe tudo aqui.
              </div>
            ) : (
              <ul className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200">
                {data.recentJobs.map((j) => (
                  <li key={j.id} className="flex items-center justify-between gap-4 bg-white px-6 py-4">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#0b1220]">{j.jobs?.title ?? "Vaga removida"}</p>
                      <p className="truncate text-sm text-gray-500">{j.jobs?.company ?? "Empresa não informada"}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <StatusPill status={j.status} />
                      {j.jobs?.url ? (
                        <a href={j.jobs.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-[#c9932e] hover:text-[#b07d22]">
                          Ver vaga
                        </a>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {data.resumes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
              <h2 className="font-playfair text-xl font-semibold italic text-[#0b1220]">Envie seu currículo para começar</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Envie um PDF ou DOCX para gerar seu perfil, calcular o score ATS e encontrar as vagas com mais afinidade.
              </p>
              <a href="#upload" className="mt-5 inline-block rounded-full bg-[#c9932e] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#b07d22]">
                Enviar currículo
              </a>
            </div>
          ) : data.avgMatchScore == null ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
              <h2 className="font-playfair text-xl font-semibold italic text-[#0b1220]">Calcule o score das vagas</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Suas vagas salvas ainda não têm score de match. Acesse a página de vagas e use &quot;Calcular score&quot; para ver a aderência de cada oportunidade.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link href="/vagas" className="rounded-full bg-[#c9932e] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#b07d22]">
                  Calcular score das vagas
                </Link>
              </div>
            </div>
          ) : null}

          <div id="upload" className="scroll-mt-24"><DashboardUpload resumes={data.resumes} analyses={data.analyses} /></div>
        </>
      )}
    </div>
  );
}