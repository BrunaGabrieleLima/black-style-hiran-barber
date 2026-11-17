import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarClock, Clock } from "lucide-react";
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
import { useMyProfile, useSession } from "@/hooks/useAuth";
import { formatBRL, formatDateTime, STATUS_LABEL } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/agendar")({
  head: () => ({
    meta: [
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { title: "Agendar horário — Black Style Hiran Barber" },
      {
        name: "description",
        content: "Escolha barbeiro, serviço, dia e horário e acompanhe seus agendamentos na barbearia Black Style Hiran Barber.",
      },
      { property: "og:title", content: "Agendar horário — Black Style Hiran Barber" },
      { property: "og:description", content: "Reserve seu corte com o barbeiro da sua preferência em poucos toques." },
    ],
  }),
  component: AgendarPage,
});

const SLOTS = Array.from({ length: 20 }, (_, i) => {
  const total = 8 * 60 + i * 30;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
});

const PREPAY_LABEL: Record<"pix" | "credit" | "debit", string> = {
  pix: "Pix",
  credit: "Crédito",
  debit: "Débito",
};

const PREPAY_OPTIONS = [
  { value: "none", label: "Pagar depois" },
  { value: "pix", label: "Pix" },
  { value: "credit", label: "Crédito" },
  { value: "debit", label: "Débito" },
] as const;

function AgendarPage() {
  const { user } = useSession();
  const { data: profile } = useMyProfile();
  const queryClient = useQueryClient();

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Recife", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [barberId, setBarberId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [prepay, setPrepay] = useState<"none" | "pix" | "credit" | "debit">("none");


  const barbers = useQuery({
    queryKey: ["barbers", "active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("barbers")
        .select("id, name, nickname")
        .eq("active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const services = useQuery({
    queryKey: ["services", "active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("id, name, price_cents, duration_min")
        .eq("active", true)
        .order("price_cents");
      if (error) throw error;
      return data;
    },
  });

  const taken = useQuery({
    queryKey: ["taken", barberId, date],
    enabled: !!barberId && !!date,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("starts_at")
        .eq("barber_id", barberId)
        .eq("status", "scheduled")
        .gte("starts_at", `${date}T00:00:00`)
        .lte("starts_at", `${date}T23:59:59`);
      if (error) throw error;
      return (data ?? []).map((a) => new Date(a.starts_at).toTimeString().slice(0, 5));
    },
  });

  const myAppointments = useQuery({
    queryKey: ["my-appointments", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("id, starts_at, status, notes, barbers(name), services(name, price_cents)")
        .eq("client_id", user!.id)
        .order("starts_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      if (!barberId || !serviceId || !date || !time) throw new Error("Preencha barbeiro, serviço, data e horário.");
      const localDay = new Date(`${date}T12:00:00`).getDay();
      if (localDay === 0) throw new Error("Não há atendimento aos domingos.");
      const duration = selectedService?.duration_min ?? 30;
      const [hour, minute] = time.split(":").map(Number);
      if (hour * 60 + minute + duration > 18 * 60) throw new Error("Este serviço ultrapassa o horário de encerramento (18h).");
      const prepayNote = prepay === "none" ? "" : `[Pagamento adiantado: ${PREPAY_LABEL[prepay]}]`;
      const finalNotes = [notes.trim(), prepayNote].filter(Boolean).join(" ");
      const { error } = await supabase.from("appointments").insert({
        client_id: user!.id,
        client_name: profile?.full_name ?? "",
        client_phone: profile?.phone ?? null,
        barber_id: barberId,
        service_id: serviceId,
        starts_at: new Date(`${date}T${time}:00`).toISOString(),
        notes: finalNotes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(
        prepay === "none"
          ? "Horário agendado!"
          : `Horário agendado! Pagamento adiantado via ${PREPAY_LABEL[prepay]} sinalizado ao barbeiro.`,
      );
      setTime("");
      setNotes("");
      setPrepay("none");
      queryClient.invalidateQueries({ queryKey: ["my-appointments"] });
      queryClient.invalidateQueries({ queryKey: ["taken"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });


  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("appointments").update({ status: "cancelled" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Agendamento cancelado.");
      queryClient.invalidateQueries({ queryKey: ["my-appointments"] });
      queryClient.invalidateQueries({ queryKey: ["taken"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const selectedService = services.data?.find((s) => s.id === serviceId);

  return (
    <AppShell title="Agendar horário" subtitle="Escolha o barbeiro, o serviço e o horário que combina com você.">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Card className="surface-panel">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <CalendarClock className="size-5 text-primary" /> Novo agendamento
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Barbeiro</Label>
              <Select value={barberId} onValueChange={setBarberId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o barbeiro" />
                </SelectTrigger>
                <SelectContent>
                  {(barbers.data ?? []).map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.nickname ? `${b.name} (${b.nickname})` : b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Serviço</Label>
              <Select value={serviceId} onValueChange={setServiceId}>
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
              {selectedService ? (
                <p className="text-xs text-muted-foreground">
                  Duração aproximada: {selectedService.duration_min} min
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Data</Label>
              <Input id="date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label>Horário</Label>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                {SLOTS.map((slot) => {
                  const isTaken = (taken.data ?? []).includes(slot);
                  const [hour, minute] = slot.split(":").map(Number);
                  const exceedsClosing = hour * 60 + minute + (selectedService?.duration_min ?? 30) > 18 * 60;
                  const isSunday = new Date(`${date}T12:00:00`).getDay() === 0;
                  return (
                    <Button
                      key={slot}
                      type="button"
                      size="sm"
                      variant={time === slot ? "default" : "outline"}
                      disabled={isTaken || !barberId || exceedsClosing || isSunday}
                      onClick={() => setTime(slot)}
                    >
                      {slot}
                    </Button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">Atendimento: segunda a sábado, das 08h às 18h. Os horários dependem da duração do serviço.</p>
              {!barberId ? (
                <p className="text-xs text-muted-foreground">Selecione um barbeiro para ver os horários livres.</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label>Adiantar pagamento (opcional)</Label>
              <div className="grid grid-cols-4 gap-2">
                {PREPAY_OPTIONS.map((o) => (
                  <Button
                    key={o.value}
                    type="button"
                    size="sm"
                    variant={prepay === o.value ? "default" : "outline"}
                    onClick={() => setPrepay(o.value)}
                  >
                    {o.label}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                O barbeiro é avisado da forma de pagamento escolhida e confirma o recebimento no caixa.
              </p>
            </div>

            <div className="space-y-2">

              <Label htmlFor="notes">Observações</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Alguma preferência de corte?"
              />
            </div>

            <Button className="w-full" onClick={() => create.mutate()} disabled={create.isPending}>
              Confirmar agendamento
            </Button>
          </CardContent>
        </Card>

        <Card className="surface-panel">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <Clock className="size-5 text-primary" /> Meus agendamentos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(myAppointments.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">Você ainda não tem agendamentos.</p>
            ) : null}
            {(myAppointments.data ?? []).map((a) => (
              <div key={a.id} className="rounded-md border border-border bg-card/60 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{a.services?.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatDateTime(a.starts_at)} · {a.barbers?.name}
                    </p>
                    <p className="mt-1 text-sm text-primary">{formatBRL(a.services?.price_cents ?? 0)}</p>
                  </div>
                  <Badge variant={a.status === "cancelled" ? "outline" : "secondary"}>
                    {STATUS_LABEL[a.status] ?? a.status}
                  </Badge>
                </div>
                {a.status === "scheduled" ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 text-destructive"
                    onClick={() => cancel.mutate(a.id)}
                  >
                    Cancelar
                  </Button>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
