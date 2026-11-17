import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Scissors } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/standalone/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Redefinir senha — Black Style Hiran Barber" },
      { property: "og:description", content: "Defina uma nova senha para acessar sua conta na Black Style Hiran Barber." },
      { title: "Redefinir senha — Black Style Hiran Barber" },
      { name: "description", content: "Defina uma nova senha para acessar sua conta na Black Style Hiran Barber." },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  // O link do e-mail traz o token de recuperação na URL (#access_token=...&type=recovery
  // ou ?token_hash=...&type=recovery). Precisamos transformá-lo em sessão antes de
  // chamar updateUser, senão o Supabase responde "Auth session missing".
  useEffect(() => {
    async function establishRecoverySession() {
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const query = new URLSearchParams(window.location.search);

      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");
      const tokenHash = query.get("token_hash") || hash.get("token_hash");
      const type = query.get("type") || hash.get("type");

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (error) {
          setSessionError("Link inválido ou expirado. Solicite um novo e-mail de redefinição.");
          return;
        }
        setSessionReady(true);
        return;
      }

      if (tokenHash && type === "recovery") {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
        if (error) {
          setSessionError("Link inválido ou expirado. Solicite um novo e-mail de redefinição.");
          return;
        }
        setSessionReady(true);
        return;
      }

      // Talvez a sessão de recuperação já exista (usuário já clicou no link antes).
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setSessionReady(true);
        return;
      }

      setSessionError("Link inválido ou expirado. Solicite um novo e-mail de redefinição.");
    }

    establishRecoverySession();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("As senhas não coincidem.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Senha definida com sucesso!");
    navigate({ to: "/agendar", replace: true });
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <Scissors className="size-6 text-primary" />
            <span className="font-display text-3xl">Black Style Hiran Barber</span>
          </Link>
        </div>

        <div className="surface-panel rounded-lg p-6">
          <h1 className="mb-4 font-display text-2xl">Definir nova senha</h1>
          {sessionError ? (
            <div className="space-y-4">
              <p className="text-sm text-destructive">{sessionError}</p>
              <Button asChild variant="outline" className="w-full">
                <Link to="/auth">Voltar para o login</Link>
              </Button>
            </div>
          ) : !sessionReady ? (
            <p className="text-sm text-muted-foreground">Validando seu link de redefinição…</p>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">Nova senha</Label>
              <Input
                id="new-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirmar senha</Label>
              <Input
                id="confirm-password"
                type="password"
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              Salvar senha
            </Button>
          </form>
          )}
        </div>
      </div>
    </div>
  );
}
