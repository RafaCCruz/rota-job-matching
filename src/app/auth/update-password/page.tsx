"use client";

import { useState } from "react";
import { updatePasswordAction } from "@/lib/auth-actions";

export default function UpdatePasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    if (password.length < 8) {
      setError("A senha precisa de pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("As senhas não conferem.");
      return;
    }
    setLoading(true);
    try {
      const r = await updatePasswordAction(form);
      if (r?.error) {
        setError(r.error);
        setLoading(false);
      }
    } catch {
      setError("Falha ao atualizar. Tente novamente.");
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md">
        <h1 className="font-playfair text-3xl font-semibold italic text-[#0b1220]">Nova senha</h1>
        <p className="mt-1 text-sm text-gray-500">Defina uma nova senha para sua conta.</p>
        {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600" htmlFor="password">Nova senha</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-[#0b1220] outline-none focus:border-[#c9932e]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600" htmlFor="confirm">Confirmar nova senha</label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              required
              minLength={8}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-[#0b1220] outline-none focus:border-[#c9932e]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#c9932e] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#b07d22] disabled:opacity-50"
          >
            {loading ? "Salvando…" : "Salvar nova senha"}
          </button>
        </form>
      </div>
    </main>
  );
}