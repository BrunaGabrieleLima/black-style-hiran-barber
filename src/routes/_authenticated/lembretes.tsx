import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, Check, MessageCircle, Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/standalone/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, reminderMessage, whatsappLink } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/lembretes")({
  head: () => ({
    meta: [
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { title: "Lembretes de agendamento — Black Style Hiran Barber" },
      {
        name: "description",
        content: "Envie lembretes por WhatsApp aos clientes um dia antes e uma hora antes do horário marcado.",
      },
      { property: "og:title", content: "Lembretes de agendamento — Black Style Hiran Barber" },
      { property: "og:description", content: "Controle de avisos automáticos de agendamento da barbearia." },
    ],
  }),
  component: LembretesPage,
});

type Kind = "24h" | "1h";

function LembretesPage() {
  const queryClient = useQueryClient();

  const upcoming = useQuery({
    queryKey: ["reminders"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const now = new Date();
      const limit = new Date(now.getTime() + 30 * 60 * 60 * 1000);
      const { data, error } = await supabase
        .from("appointments")
        .select(
          "id, starts_at, client_name, client_phone, reminder_24h_sent_at, reminder_1h_sent_at, barbers(name), services(name)",
        )
        .eq("status", "scheduled")
        .gte("starts_at", now.toISOString())
        .lte("starts_at", limit.toISOString())
        .order("starts_at");
      if (error) throw error;
      return data;
    },
  });

  const markSent = useMutation({
    mutationFn: async ({ id, kind }: { id: string; kind: Kind }) => {
      const patch =
        kind === "24h"
          ? { reminder_24h_sent_at: new Date().toISOString() }
          : { reminder_1h_sent_at: new Date().toISOString() };
      const { error } = await supabase.from("appointments").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reminders"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = upcoming.data ?? [];
  const now = Date.now();

  function dueKind(startsAt: string): Kind | null {
    const diffMin = (new Date(startsAt).getTime() - now) / 60000;
    if (diffMin <= 90) return "1h";
    if (diffMin <= 26 * 60) return "24h";
    return null;
  }

  return (
    <AppShell
      title="Lembretes"
      subtitle="Avise o cliente um dia antes e uma hora antes do horário. Um toque envia a mensagem pronta no WhatsApp."
    >
      <Card className="surface-panel">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-2xl">
            <BellRing className="size-5 text-primary" /> Próximas 30 horas
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum agendamento próximo por enquanto.</p>
          ) : null}

          {rows.map((a) => {
            const kind = dueKind(a.starts_at) ?? "24h";
            const alreadySent = kind === "1h" ? a.reminder_1h_sent_at : a.reminder_24h_sent_at;
            const message = reminderMessage({
              clientName: a.client_name,
              serviceName: a.services?.name ?? "serviço",
              barberName: a.barbers?.name ?? "seu barbeiro",
              startsAt: a.starts_at,
              kind,
            });
            const link = whatsappLink(a.client_phone, message);

            return (
              <div key={a.id} className="rounded-md border border-border bg-card/60 p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{a.client_name || "Cliente"}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatDateTime(a.starts_at)} · {a.services?.name} · {a.barbers?.name}
                    </p>
                    <p className="text-xs text-muted-foreground">{a.client_phone || "Sem telefone cadastrado"}</p>
                  </div>
                  <Badge variant={kind === "1h" ? "default" : "secondary"}>
                    {kind === "1h" ? "Lembrete de 1 hora" : "Lembrete de 1 dia"}
                  </Badge>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {link ? (
                    <Button asChild size="sm" onClick={() => markSent.mutate({ id: a.id, kind })}>
                      <a href={link} target="_blank" rel="noreferrer">
                        <MessageCircle className="size-4" /> Enviar no WhatsApp
                      </a>
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" disabled>
                      <MessageCircle className="size-4" /> Sem WhatsApp
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => markSent.mutate({ id: a.id, kind })}
                    disabled={!!alreadySent}
                  >
                    <Check className="size-4" /> {alreadySent ? "Já avisado" : "Marcar como avisado"}
                  </Button>
                </div>
              </div>
            );
          })}

          <p className="flex items-start gap-2 pt-2 text-xs text-muted-foreground">
            <Mail className="mt-0.5 size-4 shrink-0" />
            O envio automático por e-mail precisa de um domínio próprio configurado. Assim que você tiver um, eu ativo
            os lembretes por e-mail sem trabalho extra.
          </p>
        </CardContent>
      </Card>
    </AppShell>
  );
}
