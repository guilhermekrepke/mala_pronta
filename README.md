# Mala Pronta

Aplicação web mobile-first para criar viagens e montar checklists de bagagem personalizados. Feita com Next.js, React, TypeScript, Tailwind CSS e React Icons, com tema Tropical Dusk.

## Executar localmente

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## MVP

- Criação de viagens com sugestões básicas e opções para praia, hospedagem, acampamento, cidade, frio e natureza.
- Data opcional da viagem com contagem regressiva no cabeçalho e destaque para a próxima viagem.
- Entrada de itens por texto ou ditado, com revisão antes de adicionar à lista.
- Categorias em pílulas horizontais; categorias e itens editáveis, removíveis e expansíveis.
- Progresso da viagem com filtro de itens pendentes ou separados.
- Persistência local com IndexedDB. Os registros ficam neste navegador e aparelho; não há sincronização entre dispositivos.
- Ditado via reconhecimento de voz do navegador. O suporte varia por navegador; o áudio pode ser processado online pelo navegador, mas não é armazenado pela aplicação.

## Validação

```bash
npm run lint
npm run build
```
