import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Scissors, Calendar, Wallet, TrendingUp, ArrowRight } from "lucide-react";
import heroImg from "@/assets/hero-barbearia.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Black Style Hiran Barber — Barbearia Premium" },
      { name: "description", content: "Agende seu corte, acompanhe serviços e pagamentos. A gestão premium da sua barbearia em um só app." },
      { property: "og:title", content: "Black Style Hiran Barber — Barbearia Premium" },
      { property: "og:description", content: "Agende seu corte, acompanhe serviços e pagamentos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <section className="relative flex min-h-screen items-center">
        <div className="absolute inset-0 z-0">
          <img
            src={heroImg}
            alt="Interior elegante de barbearia com cadeiras de couro e iluminação dourada"
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-background/40" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-20 lg:py-28">
          <div className="max-w-2xl">
            <img src="/black-style-logo.jpg" alt="Logotipo Black Style Hiran Barber" className="mb-7 h-28 w-28 rounded-full border border-primary/60 object-cover shadow-2xl sm:h-36 sm:w-36" />
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-primary">Barbearia • Segunda a sábado, 08h às 18h</p>
            <h1 className="text-gold-brown font-display text-6xl leading-[0.95] drop-shadow-[0_8px_30px_rgba(0,0,0,0.45)] sm:text-7xl lg:text-8xl">
              Black Style Hiran Barber
            </h1>
            <p className="mt-6 text-lg text-muted-foreground">
              Corte, barba e estilo na hora certa. Reserve seu horário agora e chegue pronto para se cuidar.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button asChild size="lg" className="gap-2 text-base">
                <Link to="/auth">
                  Agendar meu horário
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="text-base">
                <Link to="/auth">Entrar no app</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 border-t border-border bg-background/80 px-6 py-20 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="font-display text-3xl sm:text-4xl">Tudo que a barbearia precisa</h2>
            <p className="mt-2 text-muted-foreground">Três papéis, uma única experiência integrada.</p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <FeatureCard
              icon={<Calendar className="h-6 w-6" />}
              title="Cliente"
              description="Escolha o barbeiro, o serviço e o horário disponível em poucos toques."
            />
            <FeatureCard
              icon={<Scissors className="h-6 w-6" />}
              title="Barbeiro"
              description="Veja a agenda do dia e lance pagamentos de serviços e comissões."
            />
            <FeatureCard
              icon={<Wallet className="h-6 w-6" />}
              title="Caixa"
              description="Registre pagamentos em dinheiro, Pix, débito ou crédito com praticidade."
            />
            <FeatureCard
              icon={<TrendingUp className="h-6 w-6" />}
              title="Fundador"
              description="Dashboard com faturamento, ticket médio e ranking de barbeiros."
            />
          </div>
        </div>
      </section>

      <section className="border-t border-border px-6 py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-8 md:grid-cols-[1fr_280px]">
          <div>
            <h2 className="font-display text-4xl text-primary">Seu estilo tem hora marcada.</h2>
            <p className="mt-3 text-muted-foreground">Atendimento de segunda a sábado, das 08h às 18h. Ao lado do Box 289.</p>
            <p className="mt-2 text-muted-foreground">WhatsApp: (81) 98660-7432 • Instagram: @hiranbs</p>
            <Button asChild className="mt-6"><Link to="/auth">Agendar agora</Link></Button>
          </div>
          <img src="/black-style-banner-referencia.jpg" alt="Banner institucional Black Style Hiran Barber" className="mx-auto max-h-96 w-full max-w-64 rounded-lg border border-border object-contain shadow-2xl" loading="lazy" />
        </div>
      </section>
      <footer className="border-t border-border px-6 py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Black Style Hiran Barber. Todos os direitos reservados.
      </footer>
    </main>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="surface-panel rounded-xl p-6 transition-transform hover:-translate-y-1">
      <div className="inline-flex rounded-lg bg-primary/10 p-3 text-primary">{icon}</div>
      <h3 className="mt-4 font-display text-xl">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
