import Link from "next/link";
import HeroSpotlight, { MobileNav } from "@/components/hero-spotlight";

const NAV_LINKS = [
  { label: "Vagas", href: "/jobs" },
  { label: "Currículo", href: "/dashboard" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "Planos", href: "/register" },
  { label: "Sobre", href: "/register" },
];

export default function Hero() {
  return (
    <section className="relative w-full overflow-hidden bg-black" style={{ height: "100dvh" }}>
      {/* Nav fixa */}
      <nav className="fixed left-0 right-0 top-0 z-[100] flex items-center justify-between px-6 py-5 md:px-12">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Rota — início">
          <svg width="26" height="26" viewBox="0 0 256 256" fill="#ffffff" aria-hidden="true">
            <path d="M 256 256 L 128 256 L 0 128 L 128 128 Z M 256 128 L 128 128 L 0 0 L 128 0 Z" />
          </svg>
          <span className="font-playfair text-2xl font-medium italic text-white">Rota</span>
        </Link>
        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-white/30 bg-white/20 px-2 py-2 backdrop-blur-md md:flex">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              className="rounded-full px-4 py-1.5 text-sm font-medium text-white/80 transition-colors hover:bg-white/20 hover:text-white"
            >
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/register"
            className="hidden rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-100 md:block"
          >
            Criar Conta
          </Link>
          <MobileNav links={NAV_LINKS} />
        </div>
      </nav>

      {/* Camada base */}
      <div
        className="hero-zoom absolute inset-0 z-10 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url(/images/bg-map-dark.jpg)" }}
      />

      {/* Rota em brass (fallback ruling 1: mesma imagem nas duas camadas) */}
      <svg
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path
          d="M 340 700 C 460 580 430 380 600 360 C 780 340 850 480 1020 440 C 1140 410 1120 260 1240 220"
          fill="none"
          stroke="#c9932e"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="14 12"
          strokeDashoffset="0"
        />
        <circle cx="340" cy="700" r="6" fill="#c9932e" />
        <circle cx="340" cy="700" r="12" fill="none" stroke="#c9932e" strokeWidth="1.5" opacity="0.5" />
        <circle cx="1240" cy="220" r="6" fill="#c9932e" />
      </svg>

      {/* Spotlight (máscara canvas + imagem revelada) */}
      <HeroSpotlight image="/images/bg-map-route.jpg" />

      {/* Título */}
      <div className="pointer-events-none absolute inset-x-0 top-[22%] z-50 flex flex-col items-center px-6 text-center">
        <h1 className="text-5xl text-white md:text-7xl">
          <span className="font-playfair hero-reveal hero-anim block italic" style={{ animationDelay: "0.25s" }}>Sua próxima</span>
          <span className="hero-reveal hero-anim block" style={{ animationDelay: "0.42s" }}>rota começa aqui</span>
        </h1>
      </div>

      {/* Inferior esquerdo */}
      <p className="hero-anim hero-fade absolute bottom-14 left-12 z-50 hidden max-w-md text-sm leading-relaxed text-white/70 sm:block" style={{ animationDelay: "0.7s" }}>
        Cada candidatura é um passo mapeado: a IA analisa seu currículo e traça a rota até as vagas mais compatíveis com você.
      </p>

      {/* Inferior direito */}
      <div className="hero-anim hero-fade absolute bottom-14 right-12 z-50 flex max-w-md flex-col items-end gap-5 text-right" style={{ animationDelay: "0.85s" }}>
        <p className="text-sm leading-relaxed text-white/70">
          Anexe seu currículo e deixe a plataforma revelar o caminho: score de compatibilidade, gaps e adaptação automática para cada vaga.
        </p>
        <Link
          href="/register"
          className="rounded-full bg-[#c9932e] px-7 py-3 text-sm font-medium text-white transition-all hover:scale-[1.03] hover:bg-[#b07d22] hover:shadow-lg hover:shadow-[#c9932e]/30 active:scale-95"
        >
          Começar Busca
        </Link>
      </div>
    </section>
  );
}