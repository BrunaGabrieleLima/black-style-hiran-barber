import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Trash2, ArrowUp, ArrowDown, ExternalLink } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/standalone/client";
import { useRole } from "@/hooks/useAuth";

export const Route = createFileRoute("/_authenticated/fotos-site")({
  component: PhotosSitePage,
});

type Photo = { id: string; kind: "hero" | "gallery"; image_path: string; caption: string; sort_order: number; published: boolean };
const BUCKET = "black-style-home";
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
function photoUrl(path: string) {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
function PhotosSitePage() {
  const { role, loading } = useRole();
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<"hero" | "gallery">("gallery");
  const [busy, setBusy] = useState(false);
  const photos = useQuery({
    queryKey: ["home-photos", "admin"], enabled: role === "founder",
    queryFn: async () => {
      const { data, error } = await supabase.from("home_photos").select("id,kind,image_path,caption,sort_order,published").order("sort_order");
      if (error) throw error;
      return data as Photo[];
    },
  });
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["home-photos"] });
  };
  async function upload(file: File | undefined) {
    if (!file) return;
    if (!TYPES.includes(file.type)) return toast.error("Use JPG, PNG ou WebP.");
    if (file.size > MAX_BYTES) return toast.error("Tamanho máximo: 5 MB.");
    if (target === "gallery" && (photos.data ?? []).filter(p => p.kind === "gallery").length >= 12) {
      return toast.error("Limite de 12 fotos na galeria.");
    }
    setBusy(true);
    const path = `photos/${crypto.randomUUID()}.${file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg"}`;
    try {
      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      const existingHero = photos.data?.find(p => p.kind === "hero");
      const order = target === "gallery" ? Math.max(0, ...(photos.data ?? []).filter(p => p.kind === "gallery").map(p => p.sort_order)) + 1 : 0;
      const result = target === "hero" && existingHero
        ? await supabase.from("home_photos").update({ image_path: path }).eq("id", existingHero.id)
        : await supabase.from("home_photos").insert({ kind: target, image_path: path, sort_order: order });
      if (result.error) {
        await supabase.storage.from(BUCKET).remove([path]);
        throw result.error;
      }
      if (target === "hero" && existingHero) {
        const { error } = await supabase.storage.from(BUCKET).remove([existingHero.image_path]);
        if (error) toast.warning("Imagem atualizada, mas a anterior precisa ser removida do Storage.");
      }
      await refresh();
      toast.success(target === "hero" ? "Capa atualizada!" : "Foto adicionada à galeria!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao enviar imagem.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }
  async function remove(photo: Photo) {
    if (!confirm("Excluir esta foto da página inicial?")) return;
    setBusy(true);
    try {
      const { error } = await supabase.from("home_photos").delete().eq("id", photo.id);
      if (error) throw error;
      const { error: storageError } = await supabase.storage.from(BUCKET).remove([photo.image_path]);
      if (storageError) toast.warning("Foto removida do site; verifique o arquivo no Storage.");
      await refresh(); toast.success("Foto excluída.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Erro ao excluir."); }
    finally { setBusy(false); }
  }
  async function update(photo: Photo, patch: Partial<Pick<Photo,"caption"|"published"|"sort_order">>) {
    const { error } = await supabase.from("home_photos").update(patch).eq("id", photo.id);
    if (error) toast.error(error.message); else await refresh();
  }
  async function move(photo: Photo, direction: -1 | 1) {
    const gallery = (photos.data ?? []).filter(p=>p.kind==="gallery").sort((a,b)=>a.sort_order-b.sort_order);
    const idx = gallery.findIndex(p=>p.id===photo.id), other = gallery[idx+direction];
    if (!other) return;
    setBusy(true);
    try {
      // Use a temporary order to avoid collisions if unique ordering is added later.
      const a = await supabase.from("home_photos").update({sort_order: other.sort_order}).eq("id",photo.id);
      if (a.error) throw a.error;
      const b = await supabase.from("home_photos").update({sort_order: photo.sort_order}).eq("id",other.id);
      if (b.error) throw b.error;
      await refresh();
    } catch(e) { toast.error(e instanceof Error ? e.message : "Erro ao reordenar."); }
    finally { setBusy(false); }
  }
  return (
    <AppShell title="Fotos do site" subtitle="Gerencie as imagens exibidas aos clientes na página inicial.">
      {loading ? <p>Verificando acesso...</p> : role !== "founder" ? (
        <div className="rounded-lg border border-border p-6">Acesso exclusivo do administrador. <Link to="/agendar" className="text-primary underline">Voltar</Link></div>
      ) : <div className="space-y-8">
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-display text-2xl">Adicionar imagem</h2>
          <p className="mt-2 text-sm text-muted-foreground">Fotos JPG, PNG ou WebP de até 5 MB. Prefira fotos horizontais para a capa e verticais para a galeria.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button type="button" disabled={busy} onClick={()=>{setTarget("hero"); inputRef.current?.click();}}><ImagePlus className="mr-2 size-4"/>Trocar foto de capa</Button>
            <Button type="button" variant="outline" disabled={busy} onClick={()=>{setTarget("gallery"); inputRef.current?.click();}}><ImagePlus className="mr-2 size-4"/>Adicionar à galeria</Button>
            <Button asChild variant="ghost"><Link to="/" target="_blank">Ver página inicial <ExternalLink className="ml-2 size-4"/></Link></Button>
          </div>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e)=>void upload(e.target.files?.[0])} />
          {busy && <p className="mt-3 text-sm text-primary">Salvando alteração...</p>}
        </div>
        {photos.isError && <p className="text-destructive">Não foi possível carregar as fotos. Execute primeiro o SQL_FOTOS_HOME_V1.sql no Supabase.</p>}
        <section><h2 className="mb-4 font-display text-2xl">Foto de capa</h2>
          {photos.data?.filter(p=>p.kind==="hero").map(p=><div key={p.id} className="max-w-lg rounded-xl border border-border p-4">
            <img src={photoUrl(p.image_path)} alt="Capa atual" className="aspect-video w-full rounded-lg object-cover"/>
            <Button variant="destructive" size="sm" className="mt-3" disabled={busy} onClick={()=>void remove(p)}><Trash2 className="mr-2 size-4"/> Remover capa</Button>
          </div>)}
          {!photos.data?.some(p=>p.kind==="hero") && <p className="text-sm text-muted-foreground">Usando a imagem padrão da barbearia. Envie outra para substituí-la.</p>}
        </section>
        <section><h2 className="mb-4 font-display text-2xl">Galeria de trabalhos</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(photos.data ?? []).filter(p=>p.kind==="gallery").sort((a,b)=>a.sort_order-b.sort_order).map(p=><article key={p.id} className="rounded-xl border border-border bg-card p-3">
              <img src={photoUrl(p.image_path)} alt={p.caption || "Trabalho da Black Style"} className="aspect-[4/5] w-full rounded-lg object-cover"/>
              <Input aria-label="Legenda da foto" defaultValue={p.caption} key={p.id+":"+p.caption} placeholder="Legenda (opcional)" className="mt-3" onBlur={e=>{if(e.target.value!==p.caption) void update(p,{caption:e.target.value.slice(0,120)});}} maxLength={120}/>
              <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={p.published} onChange={e=>void update(p,{published:e.target.checked})}/> Mostrar no site</label>
              <div className="mt-3 flex gap-2">
                <Button size="icon" variant="outline" disabled={busy} aria-label="Mover foto para esquerda" onClick={()=>void move(p,-1)}><ArrowUp className="size-4"/></Button>
                <Button size="icon" variant="outline" disabled={busy} aria-label="Mover foto para direita" onClick={()=>void move(p,1)}><ArrowDown className="size-4"/></Button>
                <Button size="sm" variant="destructive" disabled={busy} onClick={()=>void remove(p)}><Trash2 className="mr-2 size-4"/>Excluir</Button>
              </div>
            </article>)}
          </div>
          {!photos.data?.some(p=>p.kind==="gallery") && <p className="text-sm text-muted-foreground">Nenhuma foto cadastrada. Adicione fotos reais de cortes para atrair clientes.</p>}
        </section>
      </div>}
    </AppShell>
  );
}
