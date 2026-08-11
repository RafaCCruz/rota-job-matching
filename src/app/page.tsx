import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <p className="text-lg text-gray-600">Rota — em construção</p>
        <div className="mt-6 flex items-center justify-center gap-4">
          <Link href="/login" className="rounded-full bg-[#0b1220] px-6 py-2.5 text-white transition-colors hover:bg-[#1a2438]">Entrar</Link>
          <Link href="/register" className="rounded-full bg-[#c9932e] px-6 py-2.5 text-white transition-colors hover:bg-[#b07d22]">Criar conta</Link>
        </div>
      </div>
    </main>
  );
}
