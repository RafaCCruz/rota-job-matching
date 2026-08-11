export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0b1220] px-4">
      <a href="/" className="mb-8 text-3xl font-semibold text-white">
        <span className="font-playfair italic text-[#c9932e]">Rota</span>
      </a>
      {children}
    </main>
  );
}
