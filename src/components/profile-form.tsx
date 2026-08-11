"use client";
import { useState } from "react";
import { updateProfileAction, type ProfileInitial } from "@/lib/profile-actions";

export interface AiProfile {
  formation: string[];
  experiences: string[];
  level: string;
  technical_skills: string[];
  soft_skills: string[];
  languages: string[];
  projects: string[];
  certifications: string[];
  areas: string[];
}

type ChipKey = "technical_skills" | "soft_skills" | "languages";
const AI_GROUPS: { key: ChipKey; label: string; placeholder: string }[] = [
  { key: "technical_skills", label: "Habilidades técnicas", placeholder: "ex.: React, TypeScript" },
  { key: "soft_skills", label: "Soft skills", placeholder: "ex.: comunicação, liderança" },
  { key: "languages", label: "Idiomas", placeholder: "ex.: inglês fluente" },
];

const inputCls =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-[#0b1220] outline-none transition-colors focus:border-[#c9932e] focus:ring-2 focus:ring-[#c9932e]/20";
const labelCls = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500";

export default function ProfileForm({ initial, aiProfile }: { initial: ProfileInitial; aiProfile: AiProfile | null }) {
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState<{ error?: string; ok?: string; notice?: string }>({});
  const [saving, setSaving] = useState(false);
  const [chips, setChips] = useState<Record<ChipKey, string[]>>(() => {
    const base: Record<ChipKey, string[]> = { technical_skills: [], soft_skills: [], languages: [] };
    if (aiProfile) {
      for (const g of AI_GROUPS) base[g.key] = Array.isArray(aiProfile[g.key]) ? aiProfile[g.key] : [];
    }
    return base;
  });
  const [chipInput, setChipInput] = useState<Record<string, string>>({});

  function setField(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  function addChip(key: ChipKey) {
    const value = chipInput[key]?.trim();
    if (!value || chips[key].includes(value)) return;
    setChips((c) => ({ ...c, [key]: [...c[key], value] }));
    setChipInput((i) => ({ ...i, [key]: "" }));
  }

  function removeChip(key: ChipKey, value: string) {
    setChips((c) => ({ ...c, [key]: c[key].filter((v) => v !== value) }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setMessage({});
    const data = new FormData(e.currentTarget);
    for (const g of AI_GROUPS) data.set(g.key, JSON.stringify(chips[g.key]));
    const result = await updateProfileAction(data);
    if (result?.error) setMessage({ error: result.error });
    else setMessage({ ok: "Perfil salvo com sucesso.", notice: result.notice });
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section className="space-y-5 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <h2 className="font-playfair text-xl font-semibold text-[#0b1220]">Dados principais</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="full_name" className={labelCls}>Nome completo</label>
            <input id="full_name" name="full_name" value={form.full_name} onChange={setField} placeholder="Seu nome" className={inputCls} />
          </div>
          <div>
            <label htmlFor="location" className={labelCls}>Localização</label>
            <input id="location" name="location" value={form.location} onChange={setField} placeholder="ex.: São Paulo, SP" className={inputCls} />
          </div>
          <div>
            <label htmlFor="desired_role" className={labelCls}>Cargo desejado</label>
            <input id="desired_role" name="desired_role" value={form.desired_role} onChange={setField} placeholder="ex.: Desenvolvedor Front-end" className={inputCls} />
          </div>
          <div>
            <label htmlFor="area" className={labelCls}>Área</label>
            <input id="area" name="area" value={form.area} onChange={setField} placeholder="ex.: Tecnologia" className={inputCls} />
          </div>
          <div>
            <label htmlFor="level" className={labelCls}>Nível</label>
            <input id="level" name="level" value={form.level} onChange={setField} placeholder="ex.: Sênior" className={inputCls} />
          </div>
          <div>
            <label htmlFor="salary_expectation" className={labelCls}>Pretensão salarial (R$)</label>
            <input id="salary_expectation" name="salary_expectation" inputMode="decimal" value={form.salary_expectation} onChange={setField} placeholder="ex.: 12000" className={inputCls} />
          </div>
          <div>
            <label htmlFor="work_type" className={labelCls}>Tipo de trabalho</label>
            <input id="work_type" name="work_type" value={form.work_type} onChange={setField} placeholder="ex.: Remoto, Híbrido, Presencial" className={inputCls} />
          </div>
        </div>
      </section>

      <section className="space-y-6 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <div>
          <h2 className="font-playfair text-xl font-semibold text-[#0b1220]">Competências</h2>
          {aiProfile ? (
            <p className="mt-1 text-sm text-gray-500">Sugeridas pela IA a partir do seu currículo. Edite, remova ou adicione como preferir.</p>
          ) : (
            <p className="mt-1 text-sm text-gray-500">Envie seu currículo em <a href="/dashboard" className="font-medium text-[#c9932e] underline">Meu Currículo</a> para a IA sugerir competências.</p>
          )}
        </div>
        {AI_GROUPS.map((g) => (
          <div key={g.key}>
            <span className={labelCls}>{g.label}</span>
            {chips[g.key].length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {chips[g.key].map((c) => (
                  <span key={c} className="inline-flex items-center gap-1.5 rounded-full bg-[#0b1220] px-3 py-1.5 text-xs font-medium text-white">
                    {c}
                    <button type="button" onClick={() => removeChip(g.key, c)} aria-label={`Remover ${c}`} className="text-white/60 transition-colors hover:text-white">×</button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                value={chipInput[g.key] ?? ""}
                onChange={(e) => setChipInput((i) => ({ ...i, [g.key]: e.target.value }))}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChip(g.key); } }}
                placeholder={g.placeholder}
                className={inputCls}
                aria-label={`Adicionar ${g.label}`}
              />
              <button type="button" onClick={() => addChip(g.key)} className="shrink-0 rounded-xl border border-[#c9932e] px-4 text-sm font-medium text-[#c9932e] transition-colors hover:bg-[#c9932e] hover:text-white">
                Adicionar
              </button>
            </div>
          </div>
        ))}
      </section>

      {message.error && <p className="text-sm text-red-600">{message.error}</p>}
      {message.ok && <p className="text-sm text-green-600">{message.ok}</p>}
      {message.notice && <p className="rounded-xl border border-[#c9932e]/40 bg-[#f5ead0] px-4 py-3 text-sm text-[#7a5c14]">{message.notice}</p>}
      <button type="submit" disabled={saving} className="rounded-full bg-[#c9932e] px-8 py-2.5 text-white transition-colors hover:bg-[#b07d22] disabled:opacity-50">
        {saving ? "Salvando..." : "Salvar perfil"}
      </button>
    </form>
  );
}
