# Comece por aqui

1. Abra `ESCOPO-E-ARQUITETURA.md` para o escopo confirmado e pendências.
2. Crie projeto novo no Supabase; execute **somente** `SQL-INSTALACAO-COMPLETA.sql` (ou todas as migrações na ordem, nunca ambos). Faça isso em um projeto vazio.
3. Confirme o primeiro administrador antes de divulgar cadastro público: o modelo original concede perfil `founder` à primeira conta.
4. Crie repositório privado no GitHub e envie os arquivos da **raiz deste ZIP**, sem `.env`.
5. Importe na Vercel como projeto TanStack Start; siga `COMECE-AQUI.md` para configuração de build e de ambiente.
6. Na Vercel, adicione `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` da sua instância Supabase.
7. Configure URLs de autenticação e e-mails no Supabase.
8. Faça testes com usuários de cada perfil e de reserva simultânea ANTES de disponibilizar para clientes.

**Não foi publicado nem conectado às suas contas.** O ZIP representa código preparado e documentação. A compilação e os testes de ponta a ponta não foram executados nesta entrega.
