"use client";
import { useState } from "react";
import Link from "next/link";
import { signInAction } from "@/lib/auth-actions";

export default function LoginForm() {
  const [message, setMessage] = useState<{ error?: string; message?: string }>({});
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = await signInAction(new FormData(e.currentTarget));
    if (result) setMessage(result);
  }
  return (
    <form onSubmit={handleSubmit} className="mx-auto mt-10 w-full max-w-md space-y-4 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold">Entrar</h1>
      <input name="email" type="email" required placeholder="E-mail" className="w-full rounded-lg border border-gray-300 px-4 py-2" />
      <input name="password" type="password" required placeholder="Senha" className="w-full rounded-lg border border-gray-300 px-4 py-2" />
      {message.error && <p className="text-sm text-red-600">{message.error}</p>}
      {message.message && <p className="text-sm text-green-600">{message.message}</p>}
      <button type="submit" className="w-full rounded-full bg-[#c9932e] px-6 py-2.5 text-white transition-colors hover:bg-[#b07d22]">Entrar</button>
      <p className="text-sm text-gray-600">Não tem conta? <Link href="/register" className="text-[#c9932e]">Criar conta</Link></p>
      <p className="text-sm text-gray-600"><Link href="/forgot-password" className="text-[#c9932e]">Esqueci minha senha</Link></p>
    </form>
  );
}
