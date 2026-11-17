export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function parseBRLToCents(value: string): number {
  const clean = value.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  const num = Number.parseFloat(clean);
  return Number.isFinite(num) ? Math.round(num * 100) : 0;
}

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  cash: "Dinheiro",
  pix: "Pix",
  debit: "Débito",
  credit: "Crédito",
};

export const STATUS_LABEL: Record<string, string> = {
  scheduled: "Agendado",
  completed: "Concluído",
  cancelled: "Cancelado",
  no_show: "Não compareceu",
};

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function onlyDigits(value: string | null | undefined): string {
  return (value ?? "").replace(/\D/g, "");
}

/** Converte um telefone brasileiro para o formato aceito pelo wa.me (55 + DDD + número). */
export function toWhatsAppNumber(phone: string | null | undefined): string | null {
  const digits = onlyDigits(phone);
  if (digits.length < 10) return null;
  return digits.startsWith("55") ? digits : `55${digits}`;
}

export function whatsappLink(phone: string | null | undefined, message: string): string | null {
  const number = toWhatsAppNumber(phone);
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function reminderMessage(params: {
  clientName: string;
  serviceName: string;
  barberName: string;
  startsAt: string;
  kind: "24h" | "1h";
}): string {
  const when = formatDateTime(params.startsAt);
  const hora = new Date(params.startsAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const nome = params.clientName?.trim() || "tudo bem";
  if (params.kind === "1h") {
    return `Olá, ${nome}! Passando para lembrar: seu horário na Black Style Hiran Barber é hoje às ${hora} com ${params.barberName} (${params.serviceName}). Te esperamos!`;
  }
  return `Olá, ${nome}! Lembrete do seu agendamento na Black Style Hiran Barber: ${when} com ${params.barberName} (${params.serviceName}). Se precisar remarcar, é só responder por aqui.`;
}
