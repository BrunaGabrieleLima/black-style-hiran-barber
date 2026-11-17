import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/standalone/client";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatBRL, parseBRLToCents } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/cadastros")({
  head: () => ({
    meta: [
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { title: "Cadastros da barbearia — Black Style Hiran Barber" },
      { name: "description", content: "Gerencie serviços, preços, duração, equipe de barbeiros e comissões." },
      { property: "og:title", content: "Cadastros da barbearia — Black Style Hiran Barber" },
      { property: "og:description", content: "Serviços, preços e equipe da barbearia em um só lugar." },
    ],
  }),
  component: CadastrosPage,
});

function CadastrosPage() {
  const queryClient = useQueryClient();

  const [sName, setSName] = useState("");
  const [sPrice, setSPrice] = useState("");
  const [sDuration, setSDuration] = useState("30");

  const [bName, setBName] = useState("");
  const [bNick, setBNick] = useState("");
  const [bPhone, setBPhone] = useState("");
  const [bRate, setBRate] = useState("50");

  const services = useQuery({
    queryKey: ["services", "manage"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("services")
        .select("id, name, price_cents, duration_min, active")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const barbers = useQuery({
    queryKey: ["barbers", "manage"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("barbers")
        .select("id, name, nickname, phone, commission_rate, active, user_id")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const addService = useMutation({
    mutationFn: async () => {
      if (!sName.trim()) throw new Error("Informe o nome do serviço.");
      const { error } = await supabase.from("services").insert({
        name: sName.trim(),
        price_cents: parseBRLToCents(sPrice),
        duration_min: Number(sDuration) || 30,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Serviço cadastrado.");
      setSName("");
      setSPrice("");
      queryClient.invalidateQueries({ queryKey: ["services"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateService = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: { active?: boolean } }) => {
      const { error } = await supabase.from("services").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const addBarber = useMutation({
    mutationFn: async () => {
      if (!bName.trim()) throw new Error("Informe o nome do barbeiro.");
      const { error } = await supabase.from("barbers").insert({
        name: bName.trim(),
        nickname: bNick || null,
        phone: bPhone || null,
        commission_rate: Number(bRate) || 50,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Barbeiro cadastrado.");
      setBName("");
      setBNick("");
      setBPhone("");
      queryClient.invalidateQueries({ queryKey: ["barbers"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateBarber = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: { active?: boolean; commission_rate?: number } }) => {
      const { error } = await supabase.from("barbers").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["barbers"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <AppShell title="Cadastros" subtitle="Serviços, preços, equipe e comissões da barbearia.">
      <Tabs defaultValue="services">
        <TabsList>
          <TabsTrigger value="services">Serviços</TabsTrigger>
          <TabsTrigger value="barbers">Barbeiros</TabsTrigger>
        </TabsList>

        <TabsContent value="services" className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <Card className="surface-panel">
            <CardHeader>
              <CardTitle className="font-display text-2xl">Novo serviço</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="sname">Nome</Label>
                <Input id="sname" value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Corte navalhado" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="sprice">Preço</Label>
                  <Input id="sprice" value={sPrice} onChange={(e) => setSPrice(e.target.value)} placeholder="45,00" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sdur">Duração (min)</Label>
                  <Input id="sdur" type="number" value={sDuration} onChange={(e) => setSDuration(e.target.value)} />
                </div>
              </div>
              <Button className="w-full" onClick={() => addService.mutate()} disabled={addService.isPending}>
                Cadastrar serviço
              </Button>
            </CardContent>
          </Card>

          <Card className="surface-panel">
            <CardHeader>
              <CardTitle className="font-display text-2xl">Serviços cadastrados</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(services.data ?? []).map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 border-b border-border pb-2">
                  <div>
                    <p className="font-medium">{s.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatBRL(s.price_cents)} · {s.duration_min} min
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{s.active ? "Ativo" : "Inativo"}</span>
                    <Switch
                      checked={s.active}
                      onCheckedChange={(v) => updateService.mutate({ id: s.id, patch: { active: v } })}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="barbers" className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <Card className="surface-panel">
            <CardHeader>
              <CardTitle className="font-display text-2xl">Novo barbeiro</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="bname">Nome</Label>
                <Input id="bname" value={bName} onChange={(e) => setBName(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="bnick">Apelido</Label>
                  <Input id="bnick" value={bNick} onChange={(e) => setBNick(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="brate">Comissão (%)</Label>
                  <Input id="brate" type="number" value={bRate} onChange={(e) => setBRate(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bphone">WhatsApp</Label>
                <Input id="bphone" value={bPhone} onChange={(e) => setBPhone(e.target.value)} />
              </div>
              <Button className="w-full" onClick={() => addBarber.mutate()} disabled={addBarber.isPending}>
                Cadastrar barbeiro
              </Button>
              <p className="text-xs text-muted-foreground">
                Quando o barbeiro criar a própria conta escolhendo "Barbeiro", ele entra automaticamente na equipe com
                acesso ao caixa.
              </p>
            </CardContent>
          </Card>

          <Card className="surface-panel">
            <CardHeader>
              <CardTitle className="font-display text-2xl">Equipe</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(barbers.data ?? []).map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-3 border-b border-border pb-2">
                  <div>
                    <p className="font-medium">
                      {b.name} {b.nickname ? <span className="text-muted-foreground">({b.nickname})</span> : null}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {b.phone ?? "sem telefone"} · {b.user_id ? "conta vinculada" : "sem login"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-20">
                      <Input
                        type="number"
                        defaultValue={Number(b.commission_rate)}
                        onBlur={(e) =>
                          updateBarber.mutate({ id: b.id, patch: { commission_rate: Number(e.target.value) } })
                        }
                      />
                    </div>
                    <Switch
                      checked={b.active}
                      onCheckedChange={(v) => updateBarber.mutate({ id: b.id, patch: { active: v } })}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
