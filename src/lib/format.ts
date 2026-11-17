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
  const firstName = params.clientName?.trim().split(/\s+/)[0] || "cliente";
  const date = new Date(params.startsAt);
  const day = date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const time = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  // O mesmo texto aprovado e usado nos lembretes de 24h e 1h.
  return `Olá, ${firstName}! 💈\n\nPassando para lembrar do seu agendamento na *Black Style Hiran Barber*:\n\n📅 *Data:* ${day}\n🕙 *Horário:* ${time}\n✂️ *Barbeiro:* ${params.barberName}\n💈 *Serviço:* ${params.serviceName}\n\nSeu horário está reservado! Aguardamos você para cuidar do seu estilo. Até lá! ✨`;
}
