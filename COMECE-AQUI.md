# Black Style Hiran Barber — instalação

Este pacote é uma adaptação do código fornecido, preservando as telas e as funcionalidades da versão `app-vercel` do ZIP original. A marca visível foi alterada de “The Black Barbershop” para “Black Style Hiran Barber”. A foto ilustrativa e os serviços e barbeiros de exemplo foram preservados e precisam ser revisados.

## Ordem recomendada

1. Crie um projeto **novo e vazio** no Supabase.
2. No SQL Editor, execute `SQL-INSTALACAO-COMPLETA.sql` **uma única vez** (ou execute as quatro migrações da pasta `supabase/migrations` na ordem do nome, não ambos).
3. Crie um repositório privado no GitHub e envie o conteúdo desta pasta para a raiz do repositório. Não envie senhas nem `.env`.
4. Importe o repositório na Vercel (aplicação TanStack Start, Node 22.x; build `bun run build`, instalação `bun install --frozen-lockfile`; não configure output como `dist`).
5. Configure as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` com os valores do projeto novo do Supabase. A chave deve ser **publicável**, nunca `service_role` nem secret.
6. No Supabase Auth, habilite e-mail/senha, configure Site URL e Redirect URLs para o domínio da Vercel, incluindo `/auth` e `/reset-password`. Configure o serviço de e-mail para produção.
7. Antes de divulgar o endereço, crie você mesmo a **primeira conta**. O gatilho do banco atribui `founder` à primeira conta criada; confira `public.user_roles`. **Não publique inscrições públicas antes disso.**
8. Revise equipe, preços, duração dos serviços, imagem da barbearia e horários; os dados iniciais são exemplos.

## Recursos existentes

Agendamento por barbeiro/serviço/horário, login, área do barbeiro, painel gerencial, lançamentos de pagamentos, comissões, lembretes manuais via WhatsApp e recuperação de senha.

## Cuidados antes de uso real

- Ainda não há garantia transacional no banco contra dupla reserva do mesmo horário.
- Lembretes de WhatsApp são manuais; não há envio automático nem pagamento Pix/cartão integrado.
- As políticas existentes permitem alterações relativamente amplas em agendamentos e pagamentos; faça revisão de permissões antes da abertura ao público.
- O código não inclui dados e contas do antigo backend Lovable.
- A publicação real na Vercel e execução das migrações dependem das contas externas. Este pacote não significa que o deploy já tenha sido realizado.

O documento `README.md` contém instruções detalhadas da exportação original.
