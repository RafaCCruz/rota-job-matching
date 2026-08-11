const ADZUNA_BASE = "https://api.adzuna.com/v1/api/jobs";

export interface AdzunaJob {
  id: string;
  title: string;
  company: { display_name: string };
  location: { display_name: string };
  salary_min: number | null;
  salary_max: number | null;
  salary_is_predicted: string;
  redirect_url: string;
  created: string;
  description: string;
  contract_type: string | null;
  category: { label: string };
}

export async function searchAdzuna(
  params: { what?: string; where?: string; maxDays?: number; page?: number } = {}
) {
  const appId = process.env.ADZUNA_APP_ID!;
  const apiKey = process.env.ADZUNA_API_KEY!;
  const country = process.env.ADZUNA_COUNTRY ?? "br";
  const url = new URL(`${ADZUNA_BASE}/${country}/search/${params.page ?? 1}`);
  url.searchParams.set("app_id", appId);
  url.searchParams.set("app_key", apiKey);
  url.searchParams.set("results_per_page", "20");
  if (params.what) url.searchParams.set("what", params.what);
  if (params.where) url.searchParams.set("where", params.where);
  if (params.maxDays) url.searchParams.set("max_days_old", String(params.maxDays));
  const res = await fetch(url.toString(), { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`Adzuna ${res.status}`);
  const data = await res.json();
  return (data.results ?? []) as AdzunaJob[];
}

export function normalizeAdzunaJob(job: AdzunaJob) {
  return {
    source: "adzuna",
    external_id: job.id,
    title: job.title,
    company: job.company?.display_name ?? null,
    location: job.location?.display_name ?? null,
    work_type: job.contract_type ?? null,
    salary_min: job.salary_min ?? null,
    salary_max: job.salary_max ?? null,
    currency: "BRL",
    description: job.description ?? null,
    url: job.redirect_url,
    // fetched_at: não incluir — default now() na coluna não sofre overwrite no upsert
    published_at: job.created ? new Date(job.created) : null,
  };
}