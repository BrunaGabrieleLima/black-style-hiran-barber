import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowUpRight, CalendarDays, Instagram, MapPin, MessageCircle, Scissors } from "lucide-react";
import { supabase } from "@/integrations/standalone/client";
import heroImg from "@/assets/hero-barbearia.jpg";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Black Style Hiran Barber | Agende seu horário" },
    { name: "description", content: "Corte, barba e estilo. Agende seu horário na Black Style Hiran Barber, segunda a sábado, das 08h às 18h." },
    { property: "og:title", content: "Black Style Hiran Barber" },
    { property: "og:description", content: "Seu estilo começa aqui. Escolha seu horário!" },
  ] }),
  component: LandingPage,
});

type HomePhoto = { id: string; kind: "hero"|"gallery"; image_path: string; caption: string; sort_order: number };
function photoUrl(path: string) { return supabase.storage.from("black-style-home").getPublicUrl(path).data.publicUrl; }

function LandingPage() {
  const photos = useQuery({
    queryKey: ["home-photos", "public"],
    queryFn: async () => {
      const { data, error } = await supabase.from("home_photos")
        .select("id,kind,image_path,caption,sort_order").eq("published", true).order("sort_order");
      if (error) throw error;
      return data as HomePhoto[];
    }, staleTime: 60_000, retry: false,
  });
  const hero = photos.data?.find(p => p.kind === "hero");
  const gallery = photos.data?.filter(p => p.kind === "gallery") ?? [];
  const contact = "https://wa.me/5581986607432";
  const locationAddress = "Feira Nova de Afogados, ao lado do Box 289";
  // Link oficial compartilhado pela barbearia.
  const googleMapsUrl = "https://maps.app.goo.gl/NvtwG2oHXmAigNEFA";
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="absolute inset-x-0 top-0 z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <span className="font-display text-xl tracking-wider text-primary sm:text-2xl">BLACK STYLE</span>
        <div className="flex items-center gap-3">
          <Link to="/auth" className="text-sm text-muted-foreground hover:text-primary">Entrar</Link>
          <Button asChild size="sm"><Link to="/auth">Agendar</Link></Button>
        </div>
      </header>
      <section className="relative flex min-h-[780px] items-center overflow-hidden py-28 sm:min-h-screen">
        <div className="absolute inset-0">
          <img src={hero ? photoUrl(hero.image_path) : heroImg} alt="Ambiente da Black Style Hiran Barber" className="h-full w-full object-cover opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/40" />
        </div>
        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 sm:px-8">
          <div className="max-w-3xl">
            <img src="/black-style-logo.jpg" alt="Logo Black Style Hiran Barber" className="mb-7 size-44 rounded-full border-2 border-primary/60 object-cover shadow-2xl sm:size-56" />
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-primary sm:text-sm">Segunda a sábado • 08h às 18h</p>
            <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Como chegar à Black Style: abrir ${locationAddress} no Google Maps`} className="group mt-3 inline-flex max-w-full items-center gap-3 rounded-lg border border-primary/60 bg-primary/10 px-4 py-3 text-left transition-colors hover:border-primary hover:bg-primary/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
              <MapPin aria-hidden="true" className="size-5 shrink-0 text-primary" />
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-xs leading-snug text-foreground sm:text-sm">{locationAddress}</span>
                <span className="text-sm font-bold text-primary underline underline-offset-4">Como chegar • Abrir no Google Maps</span>
              </span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
            <h1 className="mt-4 font-display text-6xl leading-[0.95] text-gold-brown sm:text-7xl lg:text-8xl">BLACK STYLE HIRAN BARBER</h1>
            <p className="mt-4 font-display text-3xl tracking-wide sm:text-4xl">Seu estilo começa aqui.</p>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">Mais que um corte, uma experiência de cuidado, estilo e confiança. Escolha seu serviço e reserve seu horário.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to="/auth"><CalendarDays className="mr-2 size-5"/>Agendar meu horário <ArrowRight className="ml-2 size-4"/></Link></Button>
              <Button asChild size="lg" variant="outline"><a href={contact} target="_blank" rel="noopener noreferrer"><MessageCircle className="mr-2 size-5"/>WhatsApp</a></Button>
            </div>
          </div>
        </div>
      </section>
      <section className="border-t border-border px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex items-center gap-3 text-primary"><Scissors/><span className="text-sm font-bold uppercase tracking-widest">O cuidado que seu estilo merece</span></div>
          <h2 className="font-display text-5xl sm:text-6xl">Cabelo, barba e atitude.</h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">Cada detalhe conta. Do corte ao acabamento, venha cuidar do seu visual com a Black Style.</p>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {[{title:"Corte de cabelo",desc:"Um corte que valoriza seu estilo."},{title:"Barba",desc:"Definição, cuidado e acabamento."},{title:"Cabelo e barba",desc:"Seu visual completo em uma visita."}].map(item=><div key={item.title} className="rounded-xl border border-border bg-card p-6"><h3 className="font-display text-2xl text-primary">{item.title}</h3><p className="mt-2 text-sm text-muted-foreground">{item.desc}</p></div>)}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Consulte no agendamento a lista atual de serviços e valores disponíveis.</p>
        </div>
      </section>
      <section id="galeria" className="border-t border-border px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-5xl">Estilo que fala por si.</h2>
          <p className="mt-3 text-muted-foreground">Conheça os trabalhos da Black Style Hiran Barber.</p>
          {photos.isError ? (
            <p className="mt-8 rounded-xl border border-border bg-card p-6 text-muted-foreground" role="status">
              Não foi possível carregar a galeria neste momento. Você pode agendar seu horário normalmente.
            </p>
          ) : gallery.length > 0 ? (
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {gallery.map(photo => (
                <figure key={photo.id} className="overflow-hidden rounded-xl border border-border bg-card">
                  <img src={photoUrl(photo.image_path)} alt={photo.caption || "Trabalho da Black Style"} className="aspect-[4/5] w-full object-cover" loading="lazy" />
                  {photo.caption && <figcaption className="p-3 text-sm text-muted-foreground">{photo.caption}</figcaption>}
                </figure>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-xl border border-border bg-card p-8 text-center sm:p-12" role="status">
              <Scissors aria-hidden="true" className="mx-auto mb-4 size-8 text-primary" />
              <p className="font-display text-2xl">Nossa galeria está sendo preparada.</p>
              <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
                Em breve, fotos reais dos cortes e acabamentos da Black Style. Enquanto isso, reserve seu horário.
              </p>
              <Button asChild className="mt-6"><Link to="/auth">Agendar meu horário <ArrowRight className="ml-2 size-4" /></Link></Button>
            </div>
          )}
        </div>
      </section>
      <section className="border-t border-border px-6 py-20"><div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-2">
        <div><h2 className="font-display text-5xl">Seu próximo corte já tem lugar.</h2><p className="mt-4 text-muted-foreground">Segunda a sábado, das 08h às 18h.</p><a href={googleMapsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Como chegar à Black Style: abrir ${locationAddress} no Google Maps`} className="group mt-4 inline-flex max-w-full items-center gap-3 rounded-lg border border-primary/60 bg-primary/10 px-4 py-3 text-left transition-colors hover:border-primary hover:bg-primary/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"><MapPin aria-hidden="true" className="size-5 shrink-0 text-primary"/><span className="flex min-w-0 flex-col gap-1"><span className="text-xs leading-snug text-foreground sm:text-sm">{locationAddress}</span><span className="text-sm font-bold text-primary underline underline-offset-4">Como chegar • Abrir no Google Maps</span></span><ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></a></div>
        <div className="flex flex-col items-start justify-center gap-3"><Button asChild size="lg"><Link to="/auth">Reservar meu horário <ArrowRight className="ml-2 size-4"/></Link></Button><a className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary" href={contact} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4"/> WhatsApp (81) 98660-7432</a><a className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary" href="https://www.instagram.com/hiranbs/" target="_blank" rel="noopener noreferrer"><Instagram className="size-4"/> @hiranbs</a></div>
      </div></section>
      <footer className="border-t border-border px-6 py-7 text-center text-sm text-muted-foreground">© {new Date().getFullYear()} Black Style Hiran Barber • <Link to="/auth" className="hover:text-primary">Acesso administrativo</Link></footer>
    </main>
  );
}
