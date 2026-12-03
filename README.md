# Mala Pronta

Aplicação web mobile-first para criar viagens e montar checklists de bagagem personalizados. Feita com Next.js, React, TypeScript, Tailwind CSS e React Icons, com tema Tropical Dusk.

## Executar localmente

```bash
npm install
npm run dev
```

### Conectar ao Supabase

1. Crie um projeto no [Supabase](https://supabase.com/) e copie a Project URL e a chave publicável.
2. Na raiz do projeto, crie `.env.local` usando `.env.example` como modelo e preencha os dois valores.
3. No SQL Editor do Supabase, execute o conteúdo de `supabase/schema.sql`. Isso cria as tabelas de viagens, compartilhamento e lançamentos financeiros, com regras para cada conta acessar somente os próprios dados e checklists explicitamente compartilhados.
4. Em Authentication → Providers, deixe Email habilitado. Se a confirmação de e-mail estiver ativa, confirme o endereço antes de entrar.
5. Em Authentication → URL Configuration, configure `http://localhost:3000` como Site URL e permita `http://localhost:3000`, `http://localhost:3000/redefinir-senha` e `http://localhost:3000/compartilhar/**` como Redirect URLs. Adicione também os endereços equivalentes de produção quando publicar.
6. Para recuperação de senha, configure o e-mail de recuperação do Supabase para apontar ao app e mantenha `/redefinir-senha` nas Redirect URLs permitidas.
7. Para habilitar Google: no Google Cloud Console, crie/Configure OAuth consent screen e um OAuth Client ID do tipo Web. Copie a callback URL exibida nas configurações do provedor Google do Supabase para “Authorized redirect URIs” no Google Cloud. Depois, habilite Google em Supabase → Authentication → Providers e cadastre lá o Client ID e Client Secret. **Não coloque o Client Secret neste repositório, no `.env.local` do frontend ou em qualquer variável `NEXT_PUBLIC_`.**
8. Reinicie o servidor local com `npm run dev`. A tela inicial permite entrar ou criar uma conta; o Meu Bolso usa a mesma sessão autenticada.

Use somente a chave publicável no navegador; nunca coloque a `service_role` no código ou em variáveis `NEXT_PUBLIC_`.

## Meu Bolso

O Meu Bolso fica em uma área separada (`/bolso`) e não altera as telas ou os dados do checklist de viagem. Permite registrar receitas, despesas e reservas virtuais, acompanhar estados pendentes/confirmados, usar uma etiqueta opcional de conta financeira e consultar um resumo dos valores registrados. Receitas e despesas podem se repetir semanalmente, mensalmente ou anualmente. Sem data final definida, a série dura três anos a partir da primeira ocorrência; cada lançamento recorrente vencido é criado quando a pessoa abre o Meu Bolso, sem serviço de agendamento externo. As ocorrências geradas ficam pendentes para confirmação e a recorrência pode ser encerrada sem apagar o histórico. Editar uma ocorrência altera somente aquela ocorrência. Os valores usam centavos inteiros e os lançamentos ficam em tabelas Supabase separadas com RLS por usuário.

O ditado usa o reconhecimento de voz disponível no navegador; o áudio não é enviado nem armazenado pelo app, embora o navegador possa processá-lo online. A transcrição preenche campos separados para descrição, valor, data e tipo, com heurísticas locais para formatos comuns em português. A pessoa precisa revisar e salvar explicitamente; isso não é interpretação por IA e não substitui conferência.

Notificações, sincronização offline, importação de arquivos, integração bancária e interpretação por IA ainda não foram implementadas. Os documentos de produto do Meu Bolso estão em DRAFT; regras para atraso e sincronização offline continuam pendentes. Recorrências mensais ou anuais em dias inexistentes são limitadas ao último dia daquele mês. Por isso, o painel mostra “saldo registrado” (receitas recebidas menos despesas pagas), reservas à parte, e não afirma representar saldo bancário ou dinheiro disponível.

Listas antigas deste navegador podem ser importadas para a conta pelo botão exibido na página inicial após o login.

## Compartilhar um checklist

1. Abra uma viagem da sua conta e escolha **Compartilhar**.
2. Crie um link com acesso de **edição** ou **somente leitura** e envie-o à outra pessoa.
3. A pessoa abre o link, entra ou cria a própria conta e aceita o convite. A viagem passa a aparecer na lista de viagens da conta dela.
4. O dono pode alterar a permissão ou remover cada colaborador e revogar links. Revogar um link impede novos aceites, mas não remove quem já aceitou; remova essa pessoa na lista de colaboradores.

O compartilhamento é exclusivo do checklist daquela viagem; dados do Meu Bolso não são compartilhados. As permissões também são aplicadas no Supabase por RLS, não apenas na interface. Os links permanecem ativos até o dono revogá-los. As alterações sincronizam em tempo real quando a publicação `supabase_realtime` está habilitada para `public.trips`; o schema tenta adicioná-la ao executar. Se o projeto não tiver essa publicação, habilite Realtime para a tabela `trips` no painel do Supabase. Se duas pessoas editarem exatamente ao mesmo tempo, o app evita sobrescrever silenciosamente uma alteração e pede para recarregar e revisar a cópia mais recente.

Abra [http://localhost:3000](http://localhost:3000).

## MVP

- Criação de viagens com sugestões básicas e opções para praia, hospedagem, acampamento, cidade, frio e natureza.
- Data opcional da viagem com contagem regressiva no cabeçalho e destaque para a próxima viagem.
- Entrada de itens por texto ou ditado, com revisão antes de adicionar à lista.
- Categorias em pílulas horizontais; categorias e itens editáveis, removíveis e expansíveis.
- Progresso da viagem com filtro de itens pendentes ou separados.
- Autenticação por e-mail e senha com Supabase Auth; viagens sincronizadas pelo Supabase e protegidas por políticas RLS.
- Compartilhamento individual de viagens com convites por link, permissões de leitura/edição, gestão de colaboradores e sincronização em tempo real.
- Importação opcional das viagens antigas que estejam salvas localmente no navegador.
- Ditado via reconhecimento de voz do navegador. O suporte varia por navegador; o áudio pode ser processado online pelo navegador, mas não é armazenado pela aplicação.

## Validação

```bash
npm run lint
npm run build
```
