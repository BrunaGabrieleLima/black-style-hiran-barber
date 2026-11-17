import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarCheck, Coins, Scissors, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/standalone/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatBRL, formatDate, formatDateTime, PAYMENT_METHOD_LABEL, STATUS_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { title: "Dashboard de gestão — Black Style Hiran Barber" },
      {
        name: "description",
        content: "Faturamento, ticket médio, ranking de barbeiros e agenda da barbearia em um só painel.",
      },
      { property: "og:title", content: "Dashboard de gestão — Black Style Hiran Barber" },
      { property: "og:description", content: "Indicadores de faturamento e desempenho da equipe da barbearia." },
    ],
  }),
  component: DashboardPage,
});

const RANGES = [
  { days: 7, label: "7 dias" },
  { days: 30, label: "30 dias" },
  { days: 90, label: "90 dias" },
];

function DashboardPage() {
  const [days, setDays] = useState(30);
  const since = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - days + 1);
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }, [days]);

  const payments = useQuery({
    queryKey: ["dash-payments", days],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("id, amount_cents, method, paid_at, barber_id, barbers(name, commission_rate), services(name)")
        .gte("paid_at", since)
        .order("paid_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const appointments = useQuery({
    queryKey: ["dash-appointments", days],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("id, starts_at, status, client_name, barbers(name), services(name, price_cents)")
        .gte("starts_at", since)
        .order("starts_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const list = payments.data ?? [];
  const appts = appointments.data ?? [];

  const revenue = list.reduce((s, p) => s + p.amount_cents, 0);
  const ticket = list.length ? Math.round(revenue / list.length) : 0;
  const commissions = list.reduce(
    (s, p) => s + Math.round((p.amount_cents * Number(p.barbers?.commission_rate ?? 0)) / 100),
    0,
  );
  const scheduled = appts.filter((a) => a.status === "scheduled").length;

  const byDay = useMemo(() => {
    const map = new Map<string, number>();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      map.set(d.toISOString().slice(0, 10), 0);
    }
    list.forEach((p) => {
      const key = p.paid_at.slice(0, 10);
      if (map.has(key)) map.set(key, (map.get(key) ?? 0) + p.amount_cents);
    });
    return Array.from(map.entries()).map(([day, cents]) => ({
      day: day.slice(8, 10) + "/" + day.slice(5, 7),
      valor: cents / 100,
    }));
  }, [list, days]);

  const ranking = useMemo(() => {
    const map = new Map<string, { name: string; total: number; count: number; commission: number }>();
    list.forEach((p) => {
      const key = p.barber_id;
      const entry = map.get(key) ?? { name: p.barbers?.name ?? "—", total: 0, count: 0, commission: 0 };
      entry.total += p.amount_cents;
      entry.count += 1;
      entry.commission += Math.round((p.amount_cents * Number(p.barbers?.commission_rate ?? 0)) / 100);
      map.set(key, entry);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [list]);

  const byMethod = useMemo(() => {
    const map = new Map<string, number>();
    list.forEach((p) => map.set(p.method, (map.get(p.method) ?? 0) + p.amount_cents));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [list]);

  return (
    <AppShell title="Dashboard de gestão" subtitle="Visão do dono: faturamento, equipe e agenda da barbearia.">
      <div className="mb-6 flex gap-2">
        {RANGES.map((r) => (
          <Button key={r.days} size="sm" variant={days === r.days ? "default" : "outline"} onClick={() => setDays(r.days)}>
            {r.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Faturamento" value={formatBRL(revenue)} icon={<Coins className="size-4" />} />
        <Kpi label="Ticket médio" value={formatBRL(ticket)} icon={<TrendingUp className="size-4" />} />
        <Kpi label="Comissões" value={formatBRL(commissions)} icon={<Scissors className="size-4" />} />
        <Kpi label="Agendamentos ativos" value={String(scheduled)} icon={<CalendarCheck className="size-4" />} />
      </div>

      <Card className="surface-panel mt-6">
        <CardHeader>
          <CardTitle className="font-display text-2xl">Faturamento por dia</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byDay}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="day" stroke="var(--color-muted-foreground)" fontSize={11} interval="preserveStartEnd" />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={11} />
              <Tooltip
                contentStyle={{
                  background: "var(--color-popover)",
                  border: "1px solid var(--color-border)",
                  borderRadius: 6,
                  color: "var(--color-popover-foreground)",
                }}
                formatter={(v: number) => [`R$ ${v.toFixed(2)}`, "Faturamento"]}
              />
              <Bar dataKey="valor" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="surface-panel">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Ranking de barbeiros</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {ranking.length === 0 ? <p className="text-sm text-muted-foreground">Sem lançamentos no período.</p> : null}
            {ranking.map((b, i) => (
              <div key={b.name} className="flex items-center justify-between gap-3 border-b border-border pb-2">
                <div className="flex items-center gap-3">
                  <span className="font-display text-2xl text-primary">{i + 1}º</span>
                  <div>
                    <p className="font-medium">{b.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {b.count} atendimentos · comissão {formatBRL(b.commission)}
                    </p>
                  </div>
                </div>
                <span className="font-display text-xl">{formatBRL(b.total)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="surface-panel">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Formas de pagamento</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {byMethod.length === 0 ? <p className="text-sm text-muted-foreground">Sem dados no período.</p> : null}
            {byMethod.map(([m, total]) => (
              <div key={m}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{PAYMENT_METHOD_LABEL[m] ?? m}</span>
                  <span className="text-primary">{formatBRL(total)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${revenue ? (total / revenue) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="surface-panel">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Agenda recente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {appts.slice(0, 12).map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 border-b border-border pb-2 text-sm">
                <div>
                  <p className="font-medium">{a.client_name || "Cliente"}</p>
                  <p className="text-muted-foreground">
                    {formatDateTime(a.starts_at)} · {a.services?.name} · {a.barbers?.name}
                  </p>
                </div>
                <Badge variant={a.status === "cancelled" ? "outline" : "secondary"}>{STATUS_LABEL[a.status]}</Badge>
              </div>
            ))}
            {appts.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum agendamento no período.</p> : null}
          </CardContent>
        </Card>

        <Card className="surface-panel">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Últimos pagamentos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {list.slice(0, 12).map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 border-b border-border pb-2 text-sm">
                <div>
                  <p className="font-medium">{p.services?.name ?? "Avulso"}</p>
                  <p className="text-muted-foreground">
                    {formatDate(p.paid_at)} · {p.barbers?.name} · {PAYMENT_METHOD_LABEL[p.method]}
                  </p>
                </div>
                <span className="font-display text-lg text-primary">{formatBRL(p.amount_cents)}</span>
              </div>
            ))}
            {list.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum pagamento no período.</p> : null}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function Kpi({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <Card className="surface-panel">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
          {icon}
          {label}
        </div>
        <p className="mt-2 font-display text-3xl text-primary">{value}</p>
      </CardContent>
    </Card>
  );
}
