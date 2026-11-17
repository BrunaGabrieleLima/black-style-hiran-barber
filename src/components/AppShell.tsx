import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/standalone/client";
import { Button } from "@/components/ui/button";
import { useRole } from "@/hooks/useAuth";
import type { ReactNode } from "react";
import { BookingBell } from "@/components/BookingBell";

const NAV: { to: string; label: string; roles: string[] }[] = [
  { to: "/agendar", label: "Agendar", roles: ["client", "founder", "barber"] },
  { to: "/barbeiro", label: "Caixa do barbeiro", roles: ["barber", "founder"] },
  { to: "/lembretes", label: "Lembretes", roles: ["barber", "founder"] },
  { to: "/dashboard", label: "Dashboard", roles: ["founder"] },
  { to: "/cadastros", label: "Cadastros", roles: ["founder"] },
  { to: "/fotos-site", label: "Fotos do site", roles: ["founder"] },
];

export function AppShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const { role } = useRole();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const items = NAV.filter((item) => !role || item.roles.includes(role));

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <img src="/black-style-logo.jpg" alt="Black Style" className="size-9 rounded-full border border-primary/60 object-cover" />
            <span className="font-display text-2xl leading-none">Black Style Hiran Barber</span>
          </Link>
          <nav className="ml-auto hidden items-center gap-1 md:flex">
            {items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                activeProps={{ className: "bg-muted text-primary" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          {role === "founder" ? <div className="ml-auto md:ml-0"><BookingBell /></div> : null}
          <Button variant="ghost" size="sm" onClick={handleSignOut} className={role === "founder" ? "" : "ml-auto md:ml-0"}>
            <LogOut className="size-4" />
            <span className="hidden sm:inline">Sair</span>
          </Button>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-border px-3 py-2 md:hidden">
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="whitespace-nowrap rounded-md px-3 py-1.5 text-sm text-muted-foreground"
              activeProps={{ className: "bg-muted text-primary" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6">
          <h1 className="font-display text-4xl uppercase">{title}</h1>
          <div className="gold-rule mt-2 w-16" />
          {subtitle ? <p className="mt-3 text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
        {children}
      </main>
    </div>
  );
}
