# The Black Barbershop — código e instalação

Entrega preparada em 6 de novembro de 2026.

## 1. O que você recebeu

- **app-vercel/**: código do aplicativo adaptado para hospedagem própria. É esta pasta que você deve colocar no novo repositório GitHub.
- **source-original/**: cópia do código da Lovable antes da adaptação, para referência. Não use esta pasta como a versão pronta para Vercel: ela conserva o login e a configuração originais.
- Este guia: instalação, contas, banco, publicação e limitações.

As duas pastas incluem páginas, componentes, estilos, imagem da barbearia e os quatro scripts SQL existentes. Não incluem senhas, arquivo `.env`, dependências instaladas, arquivos compilados nem metadados privados da Lovable ou do Git.

**Não é uma cópia dos dados do banco.** Clientes, contas, senhas, horários marcados e pagamentos reais não estão no pacote. A instalação abaixo começa em um banco novo. Não exclua o aplicativo antigo nem seu banco para fazer esta instalação.

## 2. Recursos existentes e limites reais

O código contém:
- Cadastro e entrada por e-mail/senha; opção de Google após configurar seu próprio provedor.
- Agendamento com escolha de barbeiro, serviço e horário.
- Registro de pagamentos e acompanhamento de comissões pelo barbeiro.
- Painel de faturamento e gerenciamento de serviços/equipe para o fundador.
- Lembretes com abertura do WhatsApp e mensagem preenchida: o envio é manual.
- Sininho para novos agendamentos: depende de Realtime e do aplicativo aberto na conta do fundador.
- Recuperação de senha por e-mail.

**O seletor Pix/crédito/débito no agendamento registra a intenção de adiantar o pagamento nas observações; não cobra dinheiro.** Não há checkout, captura de cartão, QR Code Pix nem confirmação bancária automática.

**Não há envio automático de lembretes por e-mail ou WhatsApp**, nem notificações push com o aplicativo fechado. Esses recursos exigem desenvolvimento e serviços adicionais. A entrega preserva o que existe, não inventa integrações.

## 3. Crie seu próprio banco

Use a conta do serviço de banco externo que você pretende contratar e crie um projeto novo e vazio. Os menus desta seção se referem à sua nova conta externa, não ao backend da Lovable.

No editor SQL do projeto novo, execute os arquivos abaixo, **um de cada vez e nesta ordem**, copiando todo o conteúdo de cada arquivo:

1. `app-vercel/supabase/migrations/20260825215547_5141accd-ecbd-458d-b36a-c6e85d36d440.sql`
2. `app-vercel/supabase/migrations/20260825215604_af3ce3a6-0710-40bd-ab5f-070c9a3b72fc.sql`
3. `app-vercel/supabase/migrations/20260825215641_c1b83034-0e1b-4994-8b4c-c0709ba788b3.sql`
4. `app-vercel/supabase/migrations/20260825221746_e6bcb838-ec86-4d05-9246-498ef52e43ae.sql`

Pare se houver erro. Estes scripts criam tabelas, regras de acesso e um mecanismo de criação de perfil no cadastro; não são projetados para execução repetida em um banco já preenchido.

A primeira migração inclui **serviços, preços e dois barbeiros fictícios** da versão inicial. Não são os dados reais da sua barbearia. Depois de entrar como fundador, confira e ajuste preços e equipe antes de compartilhar o site. Os barbeiros de exemplo não estão ligados a contas de acesso.

Não desative as regras de segurança das tabelas para corrigir erros de acesso.

### Ative as notificações de novos agendamentos

Na configuração de Realtime/replicação do projeto novo, inclua a tabela `public.appointments` na publicação `supabase_realtime`. Alternativamente, após as quatro migrações, execute uma vez no editor SQL:

```sql
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'appointments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
  END IF;
END $$;
```

Este passo não libera acesso público: as regras existentes continuam limitando quem pode ler cada agendamento. Se a publicação não existir, revise a configuração do serviço de Realtime do projeto novo.

## 4. Configure entrada e recuperação de senha

No serviço de autenticação do projeto novo:

1. Ative entrada por e-mail e senha e mantenha a confirmação de e-mail habilitada.
2. Defina **Site URL** como o endereço definitivo da Vercel quando ele estiver disponível.
3. Na lista **Redirect URLs**, adicione os endereços completos desse site para `/`, `/auth` e `/reset-password`.
4. Para testes locais, adicione também `http://localhost:3000`, `http://localhost:3000/auth` e `http://localhost:3000/reset-password`.
5. Use o modelo padrão de recuperação de senha com `{{ .ConfirmationURL }}` para esta instalação. O cliente da versão exportada usa fluxo `implicit`, compatível com os tokens de recuperação tratados pela página.
6. Configure um serviço de envio de e-mail adequado à produção. O envio padrão do fornecedor pode ser limitado a endereços autorizados e limites de teste; teste cadastro e recuperação com uma conta real antes da abertura ao público.

### Google (opcional)

A versão exportada usa o Google configurado no seu novo projeto, sem depender do login intermediado pela Lovable.

- Crie credenciais OAuth de aplicativo web no Google Cloud e configure a tela de consentimento.
- Copie a **callback URL exibida pelo seu projeto novo** e registre-a como URI de redirecionamento autorizada no Google. Não confunda essa callback com `/auth` do site.
- Informe o ID do cliente e o segredo do Google nas configurações do provedor Google do projeto novo e habilite o provedor.
- Se o aplicativo Google estiver em modo de teste, adicione as contas autorizadas ou conclua a publicação apropriada.
- O segredo do Google fica no serviço de autenticação; nunca no GitHub nem em variável `VITE_`.

Sem esses passos, use e-mail/senha; o botão Google não funcionará sozinho.

## 5. Garanta sua conta de fundador antes de liberar o site

**A lógica existente torna fundador a primeira conta criada quando ainda não há um fundador no banco.** O acesso não é determinado pelo texto escolhido no formulário.

Antes de compartilhar o endereço ou permitir cadastros de outras pessoas:

1. Instale as quatro migrações.
2. Rode o site localmente conforme a próxima seção.
3. Faça você mesmo o primeiro cadastro com o e-mail que pretende usar como fundador.
4. Confirme o e-mail, entre e confira se o menu mostra o painel de gestão e os cadastros.
5. Confira a linha correspondente na tabela `public.user_roles`: deve conter `founder`.

A conta antiga não foi transferida. Mesmo usando o mesmo e-mail, será uma conta nova com outra identidade interna e uma nova senha. Fazer login com Google também cria uma conta no novo projeto; faça isso só depois de preparar as migrações e a configuração acima.

Se outra pessoa já recebeu founder indevidamente no banco novo, **não abra o site ao público**. Identifique a conta correta no serviço de autenticação e corrija a atribuição em `public.user_roles` por administração confiável. Não permita que clientes escolham ou modifiquem acesso de fundador.

O cadastro atual permite escolher barbeiro. A migração cria o papel e uma linha de barbeiro vinculada à conta, com comissão padrão. Confira a equipe e comissões. As linhas dos barbeiros fictícios não recebem vínculo com contas automaticamente; remova/inative exemplos ou ajuste conscientemente os vínculos.

## 6. Rode em seu computador

Instale Node.js **22.12 ou superior dentro da série 22** e Bun 1.4 ou superior. O pacote fixa Node 22 para a Vercel e inclui `bun.lock` na pasta adaptada.

Abra um terminal **dentro da pasta `app-vercel`** e rode:

```bash
bun install --frozen-lockfile
```

Copie `.env.example` para `.env` e preencha com os valores do **seu projeto novo**:

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

A primeira variável recebe a URL pública do projeto novo; a segunda, a chave publicável dele. Os campos acima estão vazios deliberadamente: não são credenciais utilizáveis.

A versão atual faz operações de dados pelo navegador, protegidas pelas regras do banco. Não precisa de uma chave administrativa para funcionar. **Nunca use a chave secreta/service role no lugar da chave publicável.** Tudo com prefixo `VITE_` aparece no código entregue ao navegador.

Inicie:

```bash
bun run dev --port 3000
```

Abra `http://localhost:3000` e prepare sua conta de fundador.

Para testar a compilação local:

```bash
bun run build
```

O resultado para publicação é `.vercel/output`, criado pelo adaptador Nitro. Não envie esta pasta ao GitHub: a Vercel a gera de novo. As rotas são TanStack Start, não Next.js nem um site Vite puramente estático.

## 7. Coloque o código no GitHub

1. Crie um **novo repositório privado**, por exemplo `the-black-barbershop`.
2. Envie o **conteúdo de `app-vercel`** para a raiz dele: `package.json`, `vite.config.ts`, `src`, `public`, `supabase`, `bun.lock`, `.gitignore`, `.env.example` etc.
3. Não envie a pasta `source-original`, o ZIP inteiro, `.env`, `node_modules` ou `.vercel`.
4. Pela interface web, arquivos ocultos podem ser esquecidos: confirme `.gitignore` e `.env.example`. GitHub Desktop também serve para criar e publicar o repositório a partir da pasta local.

Não substitua automaticamente um repositório já sincronizado com a Lovable: alterações no ramo conectado podem substituir o código do projeto atual. Este pacote adaptado é para um repositório separado.

## 8. Publique na Vercel

1. Na Vercel, escolha adicionar um projeto e importe o repositório novo.
2. Confirme que a pasta raiz contém `package.json`. Se você subiu `app-vercel` como uma subpasta, selecione-a em **Root Directory**.
3. Use a configuração reconhecida para **TanStack Start**; não selecione Next.js nem configure o app como Vite estático.
4. Use Node.js 22.x. Instalação: `bun install --frozen-lockfile`. Comando de geração: `bun run build`.
5. Deixe **Output Directory** sem substituição manual. O Nitro usa o preset `vercel` e gera a saída esperada; não force `dist`.
6. Adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` com os valores do seu banco novo aos ambientes utilizados.
7. Publique. Ao obter o endereço, volte à autenticação e configure Site URL e Redirect URLs conforme a seção 4.
8. Toda alteração de variável `VITE_` exige uma nova publicação/geração: essas variáveis são incorporadas durante a compilação.

A Vercel poderá pedir autorização de acesso ao GitHub; conceda acesso ao repositório correto. Novos commits nele geram novas publicações conforme as configurações da Vercel. Banco e autenticação são configurados separadamente; publicar código não aplica migrações SQL.

## 9. Validação antes de atender clientes

- Abra a página inicial e confirme a imagem e nome da barbearia.
- Cadastre e confirme a conta do fundador antes de outras contas; verifique o menu de gestão.
- Ajuste os serviços, preços, durações e barbeiros fictícios.
- Crie uma conta cliente e agende um horário.
- Em outro navegador, mantenha o fundador conectado: confira o novo horário no painel e o aviso do sininho.
- Faça login como barbeiro vinculado, lance um pagamento e confira o registro e os indicadores do fundador.
- Abra um lembrete no WhatsApp, envie manualmente e só então marque como enviado.
- Solicite recuperação de senha, abra o e-mail mais recente, defina a senha e teste uma nova entrada.
- Abra e atualize diretamente `/auth`, `/agendar`, `/barbeiro` e `/dashboard`; as páginas protegidas devem pedir login quando necessário.
- Confira que uma conta cliente não consegue ler pagamentos nem alterar serviços/equipe pelo acesso ao banco.

O pacote preserva regras da versão atual. Elas permitem atualizações amplas nos próprios agendamentos e alterações de pagamentos pelo barbeiro proprietário, e não há garantia de reserva exclusiva de um horário no banco. Recomenda-se revisar essas permissões e concorrência antes de um uso de produção mais exigente. Exportar código não equivale a uma auditoria de segurança completa.

## 10. Se quiser preservar os dados antigos

Este guia orienta uma instalação nova. Para preservar o histórico, faça uma migração separada, planejando identidade dos usuários e seus vínculos antes de importar:

- Exportação dos dados de tabelas do backend da Lovable: **More → Database → Manage → Settings → Export data**, quando disponível.
- Dados de clientes/agendamentos/pagamentos são privados; não os coloque no repositório.
- CSV de tabelas não transfere senhas, sessões nem configuração dos provedores de autenticação.
- Perfis, papéis, barbeiros, agendamentos e pagamentos possuem vínculos com IDs das contas. Contas recriadas terão novos IDs; não importe cegamente referências antigas.
- As chaves administrativas e a senha do banco gerenciado pela Lovable não são disponibilizadas. A chave e URL do novo projeto são suas e devem ser configuradas separadamente.
- Não foi feita nenhuma exportação de contas, transferência de dados, criação de repositório ou publicação na sua Vercel neste atendimento.

## 11. O que mudou na cópia adaptada

- Configuração Vite explícita com TanStack Start, React, Tailwind e Nitro `preset: "vercel"`.
- Dependências diretas da configuração da Lovable e do intermediário de Google retiradas; versões diretas fixadas e lockfile gerado.
- Novo cliente publicável em `src/integrations/standalone/client.ts`, sem armazenamento intermediado pelo editor; os tipos do banco foram mantidos.
- Google passa pelo provedor do seu próprio projeto, retornando à página pública `/auth`.
- Configuração antiga de projeto e módulos administrativos/agendamento automático não usados foram retirados da cópia adaptada; os originais ficam em `source-original`.
- Arquivo de exemplo de ambiente vazio e exclusões seguras para Git.
- Metadados individuais das páginas conferidos na cópia adaptada; imagens relativas não são anunciadas como URLs absolutas.
- Nenhuma regra de negócio ou migração original foi alterada; o app atual da Lovable continua intacto.

## 12. Verificação desta entrega e referências

A instalação das dependências e `bun run build` da cópia adaptada foram executadas com sucesso em uma pasta separada. O processo gerou a saída de funções e arquivos estáticos `.vercel/output`. Essa compilação verifica a integração de código e do adaptador, **não** as configurações da sua futura conta Vercel nem os fluxos com seu banco novo, que ainda não existe/configurado aqui.

Referências oficiais:
- TanStack Start: https://tanstack.com/start/latest/docs/framework/react/guide/hosting
- Vercel e TanStack Start: https://vercel.com/docs/frameworks/full-stack/tanstack-start
- Nitro/Vercel: https://nitro.build/deploy/providers/vercel
- Nitro/Vite: https://nitro.build/docs/vite
- GitHub: https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository

