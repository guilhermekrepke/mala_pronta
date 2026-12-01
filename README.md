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
3. No SQL Editor do Supabase, execute o conteúdo de `supabase/schema.sql`. Isso cria a tabela de viagens e as regras para cada conta acessar somente os próprios dados.
4. Em Authentication → Providers, deixe Email habilitado. Se a confirmação de e-mail estiver ativa, confirme o endereço antes de entrar.
5. Reinicie o servidor local com `npm run dev`. A tela inicial permite entrar ou criar uma conta.

Use somente a chave publicável no navegador; nunca coloque a `service_role` no código ou em variáveis `NEXT_PUBLIC_`.

O app sincroniza as viagens, alterações e checklists na nuvem. Listas antigas deste navegador podem ser importadas para a conta pelo botão exibido na página inicial após o login.

Abra [http://localhost:3000](http://localhost:3000).

## MVP

- Criação de viagens com sugestões básicas e opções para praia, hospedagem, acampamento, cidade, frio e natureza.
- Data opcional da viagem com contagem regressiva no cabeçalho e destaque para a próxima viagem.
- Entrada de itens por texto ou ditado, com revisão antes de adicionar à lista.
- Categorias em pílulas horizontais; categorias e itens editáveis, removíveis e expansíveis.
- Progresso da viagem com filtro de itens pendentes ou separados.
- Autenticação por e-mail e senha com Supabase Auth; viagens sincronizadas pelo Supabase e protegidas por políticas RLS.
- Importação opcional das viagens antigas que estejam salvas localmente no navegador.
- Ditado via reconhecimento de voz do navegador. O suporte varia por navegador; o áudio pode ser processado online pelo navegador, mas não é armazenado pela aplicação.

## Validação

```bash
npm run lint
npm run build
```
