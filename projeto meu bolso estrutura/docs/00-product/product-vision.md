# Visão do Produto

## 1. Identificação

- **Código:** PROD-001
- **Versão:** 0.1.0
- **Status:** DRAFT
- **Pacote:** 01 — Descoberta e requisitos
- **Última atualização:** 2026-11-25

## 2. Objetivo

Definir a visão inicial de um aplicativo mobile para registrar e acompanhar informações financeiras, com foco inicial em pessoas que combinam renda previsível e renda variável. Outros aspectos da vida pessoal permanecem para uma evolução futura.

## 3. Visão resumida

Construir um assistente financeiro que reduza o esforço necessário para registrar e acompanhar receitas, despesas e compromissos. No MVP, a pessoa poderá lançar dados manualmente ou falar livremente; a fala será transcrita e interpretada para gerar uma proposta financeira estruturada, que deverá ser revisada e confirmada antes de ser salva. Imagens e arquivos não foram aprovados para o MVP.

O primeiro lançamento foi definido para Android e iOS, com conta de usuário e sincronização. A operação offline deverá permitir consultar o último conjunto sincronizado e manter novos registros separados enquanto aguardam envio. O produto registra informações financeiras; não executa pagamentos ou transferências. Widget e notificações continuam pendentes de decisão.

## 4. Problema a investigar

No cenário de referência descrito, a pessoa tem uma renda de estágio relativamente previsível e faz bicos cuja renda depende dos fins de semana trabalhados. O problema prioritário é evitar assumir compromissos contando com renda de bicos que ainda não foi recebida, mantendo visíveis despesas, vencimentos e estados dos pagamentos.

Esse cenário é uma hipótese de produto, ainda sem validação com uma amostra de usuários.

## 5. Proposta de valor

- Diminuir o esforço de registrar informações.
- Converter linguagem natural em propostas estruturadas e revisáveis.
- Dar visibilidade a despesas, vencimentos, reservas virtuais e registros financeiros.
- Distinguir renda recebida de trabalho realizado ou pagamento ainda pendente.
- Permitir consulta rápida, especialmente no celular.
- Preservar o controle do usuário sobre o que será registrado e quais alertas serão exibidos.

## 6. Princípios do produto

1. **Mobile First:** experiência projetada primeiro para dispositivos móveis.
2. **Baixa fricção:** registrar informação deve exigir o mínimo de etapas razoável.
3. **Controle do usuário:** interpretação automática não equivale a autorização para gravar.
4. **Transparência:** valores previstos, confirmados, pagos e reservados devem ser diferenciados.
5. **Passividade configurável:** consulta sob demanda como padrão; alertas conforme preferências.
6. **Precisão financeira:** cálculos devem decorrer de regras explícitas e dados rastreáveis.
7. **Evolução modular:** novas áreas não devem comprometer o núcleo financeiro.
8. **Privacidade desde a concepção:** coletar e expor somente os dados necessários.

## 7. Público-alvo inicial — hipótese de trabalho

Pessoas com renda mista, como uma entrada relativamente previsível combinada a bicos variáveis, que desejam acompanhar despesas e vencimentos sem tratar renda ainda não recebida como dinheiro disponível. O cenário veio do responsável pelo produto e não valida, por si só, um segmento de mercado.

Essa hipótese deverá ser validada por entrevistas e testes de conceito. Não representa definição demográfica aprovada.

## 8. Indicadores de sucesso a validar

- Tempo médio para registrar uma despesa simples.
- Percentual de propostas interpretadas corretamente e confirmadas sem edição.
- Taxa de conclusão do fluxo de cadastro.
- Percentual de vencimentos acompanhados sem esquecimento reportado.
- Retenção e frequência de consulta ao dashboard/widget.
- Incidência de registros incorretos ou duplicados.
- Percepção de confiança e clareza dos saldos apresentados.

Metas numéricas ainda não foram definidas.

## 9. Fora do objetivo desta visão

- Prometer aconselhamento financeiro profissional.
- Executar pagamentos ou movimentar dinheiro sem autorização e integração formal.
- Conectar-se automaticamente a todos os bancos no primeiro MVP.
- Fazer a IA tomar decisões financeiras em nome do usuário.

## 10. Dependências e documentos relacionados

- `problem-statement.md`
- `scope.md`
- `open-decisions.md`
- `../01-requirements/functional-requirements.md`
- `../01-requirements/non-functional-requirements.md`

## 11. Critérios de validação

A visão será considerada aprovada quando o responsável pelo produto confirmar: problema prioritário, público inicial, proposta de valor, princípios e limites do produto.
