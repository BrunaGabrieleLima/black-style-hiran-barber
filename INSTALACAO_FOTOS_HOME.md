# Black Style Hiran Barber — Fotos do site

## Passo 1 — Supabase

Abra o SQL Editor do projeto `black-style-hiran-barber` e execute **somente** `SQL_FOTOS_HOME_V1.sql` (não execute novamente o SQL inicial do banco). Ele cria `home_photos` e o bucket público `black-style-home` com políticas de escrita exclusivas para `founder`.

## Passo 2 — GitHub

Substitua/adicione os arquivos do diretório `src` deste pacote no mesmo caminho no repositório GitHub `black-style-hiran-barber`. O novo arquivo é `src/routes/_authenticated/fotos-site.tsx`. Também houve alterações em `src/components/AppShell.tsx`, `src/integrations/supabase/types.ts` e `src/routes/index.tsx`.

**Não** envie `.env` com credenciais. Não rode migrações antigas novamente.

## Passo 3 — Vercel

Após o commit na branch `main`, verifique a nova implantação em Deployments e abra o aplicativo. Faça login com Hiran (perfil `founder`). No menu, a nova aba **Fotos do site** estará disponível.

## Como usar

- **Trocar foto de capa**: foto horizontal para topo da home; se ainda não enviar, aparece o fundo padrão.
- **Adicionar à galeria**: até 12 fotos JPG, PNG ou WebP, no máximo 5 MB cada.
- **Legenda**: digite e saia do campo para salvar.
- **Mostrar no site**: marque/desmarque a foto na galeria.
- **Setas**: movem a foto na ordem de exibição.
- **Excluir**: remove a foto da galeria e tenta excluir o arquivo público do Storage.

As fotos serão públicas aos visitantes da home. Não envie imagens privadas ou fotos de clientes sem autorização.

## Validação

1. Sem login, abra a home. Ela deverá exibir capa padrão e nenhum card de funções administrativas.
2. Faça login como Hiran e abra **Fotos do site**.
3. Adicione uma foto real de teste na galeria. Abra a home em janela anônima: ela deve aparecer.
4. Desmarque **Mostrar no site**: a foto deve desaparecer da home após atualizar.
5. Um usuário `client` não deve conseguir usar esta aba nem inserir ou apagar registros/fotos.

## Segurança

O controle visual não substitui o RLS: as políticas no banco e no Storage exigem o papel `founder` para escrita. O bucket é público apenas para a exibição intencional das fotos no site.
