import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/standalone/client";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Item = { id: string; starts_at: string; created_at: string; client_name: string };
const KEY = "tbb-bell-last-seen";

export function BookingBell() {
  const [items, setItems] = useState<Item[]>([]);
  const [lastSeen, setLastSeen] = useState<string>("");

  useEffect(() => {
    const ls = localStorage.getItem(KEY) ?? new Date(Date.now() - 864e5).toISOString();
    setLastSeen(ls);
    supabase
      .from("appointments")
      .select("id, starts_at, created_at, client_name")
      .order("created_at", { ascending: false })
      .limit(15)
      .then(({ data }) => setItems((data as Item[]) ?? []));

    const channel = supabase
      .channel(`bell-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "appointments" }, (p) => {
        const row = p.new as Item;
        setItems((prev) => [row, ...prev].slice(0, 15));
        toast.success(`Novo agendamento${row.client_name ? ": " + row.client_name : ""}!`, {
          description: new Date(row.starts_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
        });
        try { new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=").play(); } catch { /* ignore */ }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const unread = items.filter((i) => lastSeen && i.created_at > lastSeen).length;

  function markSeen(open: boolean) {
    if (!open) return;
    const now = new Date().toISOString();
    localStorage.setItem(KEY, now);
    setTimeout(() => setLastSeen(now), 3000);
  }

  return (
    <Popover onOpenChange={markSeen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="relative" aria-label="Novos agendamentos">
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <p className="mb-2 font-display text-lg">Agendamentos recentes</p>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum agendamento ainda.</p>
        ) : (
          <ul className="space-y-2">
            {items.map((i) => (
              <li key={i.id} className="flex items-center justify-between text-sm">
                <span>{i.client_name || "Cliente"} · {new Date(i.starts_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</span>
                {lastSeen && i.created_at > lastSeen && <span className="text-xs text-primary">novo</span>}
              </li>
            ))}
          </ul>
        )}
        <Link to="/dashboard" className="mt-3 block text-xs text-primary">Ver painel</Link>
      </PopoverContent>
    </Popover>
  );
}
