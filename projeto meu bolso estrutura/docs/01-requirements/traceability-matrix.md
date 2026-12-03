# Matriz Inicial de Rastreabilidade

## 1. Identificação

- **Código:** REQ-005
- **Versão:** 0.1.0
- **Status:** DRAFT
- **Última atualização:** 2026-11-25

## 2. Matriz

| Necessidade | Requisitos funcionais relacionados | Regra/decisão pendente |
|---|---|---|
| RB-001 Reduzir fricção | RF-005, RF-006, RF-007, RF-016 | DEC-009: tecnologia/processamento de IA |
| RB-002 Clareza financeira | RF-001, RF-002, RF-003, RF-004, RF-020, RF-021 | DEC-015: fórmula do disponível e projeção |
| RB-003 Acompanhar compromissos | RF-002, RF-003, RF-009 | DEC-016: casos-limite de recorrência; DEC-018: lembretes/notificações |
| RB-004 Preservar autonomia | RF-008, RF-012, RF-016, RF-021 | DEC-012 e DEC-018: privacidade e escopo de notificações |
| RB-005 Consulta rápida | RF-011, RF-013, RF-019 | DEC-008: widget; DEC-017: frescor e sincronização |
| RB-006 Evolução sustentável | RF-018, RF-019, RF-020 | DEC-013: segurança/recuperação; DEC-017: falhas e conflitos |

## 3.1 Rastreabilidade do cenário prioritário

| Cenário/necessidade | Requisitos relacionados | Decisão ou pendência |
|---|---|---|
| Evitar assumir compromissos contando com bicos não recebidos | RF-001, RF-003, RF-004 | DEC-014: cadastro antecipado de bicos; DEC-015: projeções e disponível |
| Registrar despesas recorrentes e parceladas | RF-002, RF-003 | DEC-016: datas e estados de casos-limite |
| Registrar por voz com revisão humana | RF-006, RF-007, RF-008, RF-016 | DEC-009: serviço, processamento e retenção |
| Consultar e registrar com conectividade intermitente | RF-018, RF-019 | DEC-013: conta; DEC-017: fila, falhas, conflitos e ciclo periódico |

## 4. Lacunas

A matriz será expandida quando forem definidos:
- Regras de negócio com identificadores próprios.
- Casos de uso.
- Contratos de API.
- Entidades e eventos.
- Casos de teste.
- Critérios de aceite detalhados.

## 5. Regra de manutenção

Toda alteração em requisito deve atualizar esta matriz e avaliar os artefatos dependentes.
