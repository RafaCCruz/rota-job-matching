import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerClientSupabase } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createServerClientSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link href="/dashboard" className="font-playfair text-xl font-semibold italic text-[#0b1220]">Rota</Link>
          <nav className="flex items-center gap-6 text-sm font-medium text-gray-600">
            <Link href="/vagas" className="hover:text-[#0b1220]">Vagas</Link>
            <Link href="/favorites" className="hover:text-[#0b1220]">Favoritos</Link>
            <Link href="/dashboard" className="text-[#c9932e]">Currículo</Link>
            <Link href="/dashboard" className="hover:text-[#0b1220]">Dashboard</Link>
          </nav>
          <form action="/auth/logout" method="post">
            <button type="submit" className="rounded-full border border-[#c9932e] px-4 py-1.5 text-sm text-[#c9932e] transition-colors hover:bg-[#c9932e] hover:text-white">Sair</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
