import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { BanknoteIcon, CalendarDays, Wallet } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/standalone/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMyBarber, useRole, useSession } from "@/hooks/useAuth";
import { formatBRL, formatDateTime, parseBRLToCents, PAYMENT_METHOD_LABEL, STATUS_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/barbeiro")({
  head: () => ({
    meta: [
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { title: "Caixa do barbeiro — Black Style Hiran Barber" },
      {
        name: "description",
        content: "Lance os pagamentos do dia, acompanhe sua comissão e conclua os atendimentos agendados.",
      },
      { property: "og:title", content: "Caixa do barbeiro — Black Style Hiran Barber" },
      { property: "og:description", content: "Registro rápido de pagamentos e comissões do barbeiro." },
    ],
  }),
  component: BarbeiroPage,
});

function BarbeiroPage() {
  const { user } = useSession();
  const { role } = useRole();
  const { data: myBarber } = useMyBarber();
  const queryClient = useQueryClient();

  const today = new Date().toISOString().slice(0, 10);
  const [barberId, setBarberId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("pix");
  const [paidDate, setPaidDate] = useState(today);
  const [notes, setNotes] = useState("");
  const [appointmentId, setAppointmentId] = useState<string | null>(null);

  const barbers = useQuery({
    queryKey: ["barbers", "all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("barbers").select("id, name, nickname, commission_rate").order("name");
      if (error) throw error;
      return data;
    },
  });

  const activeBarberId = myBarber?.id ?? barberId;
  const activeBarber = myBarber ?? barbers.data?.find((b) => b.id === barberId) ?? null;

  const services = useQuery({
    queryKey: ["services", "active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("id, name, price_cents")
        .eq("active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const payments = useQuery({
    queryKey: ["payments", activeBarberId],
    enabled: !!activeBarberId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("id, amount_cents, method, paid_at, notes, services(name)")
        .eq("barber_id", activeBarberId)
        .order("paid_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      return data;
    },
  });

  const agenda = useQuery({
    queryKey: ["barber-agenda", activeBarberId, today],
    enabled: !!activeBarberId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("id, starts_at, status, client_name, service_id, services(name, price_cents)")
        .eq("barber_id", activeBarberId)
        .gte("starts_at", `${today}T00:00:00`)
        .lte("starts_at", `${today}T23:59:59`)
        .order("starts_at");
      if (error) throw error;
      return data;
    },
  });

  const totals = useMemo(() => {
    const list = payments.data ?? [];
    const dayTotal = list
      .filter((p) => p.paid_at.slice(0, 10) === today)
      .reduce((sum, p) => sum + p.amount_cents, 0);
    const monthTotal = list
      .filter((p) => p.paid_at.slice(0, 7) === today.slice(0, 7))
      .reduce((sum, p) => sum + p.amount_cents, 0);
    const rate = Number(activeBarber?.commission_rate ?? 0);
    return { dayTotal, monthTotal, commission: Math.round((monthTotal * rate) / 100), rate };
  }, [payments.data, today, activeBarber]);

  const register = useMutation({
    mutationFn: async () => {
      const cents = parseBRLToCents(amount);
      if (!activeBarberId) throw new Error("Selecione o barbeiro.");
      if (cents <= 0) throw new Error("Informe o valor recebido.");
      const { error } = await supabase.from("payments").insert({
        barber_id: activeBarberId,
        service_id: serviceId || null,
        appointment_id: appointmentId,
        amount_cents: cents,
        method: method as "cash" | "pix" | "debit" | "credit",
        paid_at: new Date(`${paidDate}T${new Date().toTimeString().slice(0, 8)}`).toISOString(),
        notes: notes || null,
        created_by: user!.id,
      });
      if (error) throw error;
      if (appointmentId) {
        await supabase.from("appointments").update({ status: "completed" }).eq("id", appointmentId);
      }
    },
    onSuccess: () => {
      toast.success("Pagamento lançado!");
      setAmount("");
      setNotes("");
      setAppointmentId(null);
      setServiceId("");
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["barber-agenda"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function prefillFromAppointment(a: {
    id: string;
    service_id: string;
    services: { name: string; price_cents: number } | null;
  }) {
    setAppointmentId(a.id);
    setServiceId(a.service_id);
    setAmount(((a.services?.price_cents ?? 0) / 100).toFixed(2).replace(".", ","));
    toast.info("Atendimento carregado no lançamento.");
  }

  return (
    <AppShell
      title="Caixa do barbeiro"
      subtitle="Lance cada pagamento recebido e acompanhe sua comissão em tempo real."
    >
      {!myBarber && role === "founder" ? (
        <div className="mb-6 max-w-sm space-y-2">
          <Label>Lançar como barbeiro</Label>
          <Select value={barberId} onValueChange={setBarberId}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o barbeiro" />
            </SelectTrigger>
            <SelectContent>
              {(barbers.data ?? []).map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Recebido hoje" value={formatBRL(totals.dayTotal)} icon={<Wallet className="size-4" />} />
        <StatCard label="Mês atual" value={formatBRL(totals.monthTotal)} icon={<BanknoteIcon className="size-4" />} />
        <StatCard
          label={`Sua comissão (${totals.rate}%)`}
          value={formatBRL(totals.commission)}
          icon={<BanknoteIcon className="size-4" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card className="surface-panel">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Novo lançamento</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Serviço</Label>
              <Select
                value={serviceId}
                onValueChange={(v) => {
                  setServiceId(v);
                  const s = services.data?.find((x) => x.id === v);
                  if (s) setAmount((s.price_cents / 100).toFixed(2).replace(".", ","));
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o serviço" />
                </SelectTrigger>
                <SelectContent>
                  {(services.data ?? []).map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} — {formatBRL(s.price_cents)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="amount">Valor recebido</Label>
                <Input id="amount" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="40,00" />
              </div>
              <div className="space-y-2">
                <Label>Forma</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PAYMENT_METHOD_LABEL).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="paid">Data</Label>
              <Input id="paid" type="date" value={paidDate} onChange={(e) => setPaidDate(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pnotes">Observações</Label>
              <Textarea id="pnotes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>

            {appointmentId ? (
              <p className="text-xs text-primary">Vinculado a um agendamento — ele será marcado como concluído.</p>
            ) : null}

            <Button className="w-full" onClick={() => register.mutate()} disabled={register.isPending}>
              Lançar pagamento
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="surface-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-2xl">
                <CalendarDays className="size-5 text-primary" /> Agenda de hoje
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(agenda.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum atendimento marcado para hoje.</p>
              ) : null}
              {(agenda.data ?? []).map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-3">
                  <div>
                    <p className="font-medium">{a.client_name || "Cliente"}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatDateTime(a.starts_at)} · {a.services?.name}
                    </p>
                  </div>
                  {a.status === "scheduled" ? (
                    <Button size="sm" variant="outline" onClick={() => prefillFromAppointment(a)}>
                      Lançar
                    </Button>
                  ) : (
                    <Badge variant="secondary">{STATUS_LABEL[a.status]}</Badge>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="surface-panel">
            <CardHeader>
              <CardTitle className="font-display text-2xl">Últimos lançamentos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(payments.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum pagamento lançado ainda.</p>
              ) : null}
              {(payments.data ?? []).map((p) => (
                <div key={p.id} className="flex items-center justify-between border-b border-border pb-2 text-sm">
                  <div>
                    <p className="font-medium">{p.services?.name ?? "Avulso"}</p>
                    <p className="text-muted-foreground">
                      {formatDateTime(p.paid_at)} · {PAYMENT_METHOD_LABEL[p.method]}
                    </p>
                  </div>
                  <span className="font-display text-lg text-primary">{formatBRL(p.amount_cents)}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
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
