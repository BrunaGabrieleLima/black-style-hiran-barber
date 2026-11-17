# Black Style Hiran Barber — escopo e arquitetura (V1)

## Origem
Base preservada da exportação `app-vercel` do projeto Lovable, com identidade visual atualizada. Não é uma recriação completa do zero.

## Identidade aprovada
- Nome comercial: Black Style Hiran Barber.
- Logo: `public/black-style-logo.jpg`, fornecida pela proprietária do projeto.
- Banner de referência: `public/black-style-banner-referencia.jpg`.
- Cores: fundo preto/grafite, ouro/bronze/acobreado e branco para contraste.
- Horários informados no banner: segunda a sábado, 08h–18h.
- Contato informado: WhatsApp (81) 98660-7432, Instagram @hiranbs; localização de referência "Ao lado do Box 289". Confirmar endereço completo antes de publicar.

## Perfis e funções identificados no código
| Perfil | Recursos |
| --- | --- |
| Cliente | Autenticação, escolha de serviço, barbeiro e horário, consulta/cancelamento de agendamentos |
| Barbeiro | Agenda, lançamento de pagamentos, caixa e lembretes manuais |
| Fundador/administrador | Dashboard, gestão de cadastros, serviços, equipe e acompanhamento |

## Funcionalidades na base
- Landing page e login/recuperação de senha.
- Agendamentos por barbeiro, serviço, data e horário.
- Lançamentos e visualização de pagamentos, comissões e indicadores.
- Lembretes via WhatsApp com ação manual.
- Formas de pagamento indicadas na interface não significam cobrança online integrada.

## Arquitetura de implantação
- GitHub: repositório privado com código versionado.
- Vercel: hospedagem e deploy do aplicativo web React/TanStack Start.
- Supabase: Postgres, políticas de acesso, autenticação e tabelas de operação.
- Variáveis públicas esperadas: `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Organização do projeto
- `src/routes/`: páginas públicas, autenticação e páginas protegidas.
- `src/components/`: componentes compartilhados e navegação.
- `src/styles.css`: tema visual.
- `src/integrations/`: comunicação com Supabase.
- `supabase/migrations/`: migrações já incluídas.
- `SQL-INSTALACAO-COMPLETA.sql`: alternativa consolidada para instalar o esquema.
- `public/`: logo, banner de referência, favicon e materiais estáticos.

## Pendências antes do atendimento real
1. Validar indisponibilidade por duração COMPLETA do serviço, não só por horário inicial; garantir exclusão de reservas simultâneas no banco (transação/constraint adequada).
2. Revisar políticas RLS, permissões e autorização de pagamentos/cancelamentos.
3. Revisar barbeiros, preços, serviços e horários efetivamente praticados (banco contém registros demonstrativos).
4. Testar fuso, datas, agendamentos e cancelamentos em dispositivos móveis; horário de verão e horários locais.
5. Revisar fluxo de criação do primeiro usuário administrador (`founder`) antes de habilitar inscrições públicas.
6. Configurar redirecionamentos e serviço de e-mail no Supabase Auth.
7. Validar dados públicos do banner antes do lançamento.
8. Gerar favicon derivado da marca e verificar acessibilidade/contraste em telas.

## Limites do que foi alterado nesta versão
Atualizamos logos no topo e na landing page, seção de contato/horários, e a seleção básica de horários em intervalos de 30 minutos para o expediente 08h–18h, desabilitando domingo e horários que ultrapassam o encerramento. **Isto NÃO resolve concorrência ou sobreposição de atendimentos no banco.** SQL original foi preservado.
