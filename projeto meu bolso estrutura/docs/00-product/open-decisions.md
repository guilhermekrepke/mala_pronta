# Decisões Registradas, Pendências e Hipóteses

## 1. Identificação

- **Código:** PROD-006
- **Versão:** 0.1.0
- **Status:** DRAFT
- **Última atualização:** 2026-11-25

## 2. Objetivo

Registrar decisões e questões que não devem ser resolvidas por suposição. Os resultados abaixo foram confirmados durante a entrevista, mas permanecem DRAFT até a aprovação formal do pacote.

## 3. Decisões registradas na entrevista

| ID | Questão | Resultado registrado | Justificativa e impacto |
|---|---|---|---|
| DEC-001 | O MVP será exclusivamente financeiro? | **Decidida na entrevista:** sim; agenda e organização pessoal ficam para depois. | Mantém o foco no acompanhamento financeiro de renda mista. Agenda pessoal não entra no domínio do MVP. |
| DEC-002 | Quais plataformas serão priorizadas? | **Decidida na entrevista:** Android e iOS no primeiro lançamento. | Amplia suporte, testes e esforço de entrega; versões mínimas ainda pendentes. |
| DEC-003 | Como representar contas financeiras? | **Decidida na entrevista:** identificadores opcionais para organização; totais consolidados, sem saldo individual. | Não exigir configuração de contas nem conciliação/transferência. Não confundir com conta de usuário. |
| DEC-004 | Como representar reservas? | **Decidida na entrevista:** reserva virtual reduz o disponível registrado, sem movimentar dinheiro. | O saldo real não muda. A fórmula completa do disponível ainda está pendente em DEC-015. |
| DEC-005 | Haverá operação offline? | **Decidida na entrevista:** consultar o último conjunto sincronizado e enfileirar registros offline em lista separada; não afetam totais sincronizados até confirmação do servidor. | Enviar ao reconectar e ao abrir online; atualização periódica desejada a cada seis horas. Garantias e conflitos pendentes em DEC-017. |
| DEC-006 | Quais entradas entram no MVP? | **Decidida na entrevista:** lançamento manual e entrada por voz; voz é transcrita e interpretada em proposta confirmável. | Texto/voz não autorizam gravação automática. Arquivos não foram aprovados para o MVP; ver DEC-007. |
| DEC-007 | Quais arquivos serão aceitos? | **Pendente.** | Importação de arquivos não foi aprovada para o MVP. |
| DEC-008 | O widget entra no primeiro lançamento? | **Pendente.** | Plataforma escolhida, mas conteúdo e prioridade do widget não foram decididos. |
| DEC-009 | Como será o processamento de voz/IA? | **Pendente.** A capacidade funcional foi definida; serviço e processamento não. | Escolha afeta privacidade, custo, latência, disponibilidade e retenção de áudio/transcrição. |
| DEC-010 | Qual modelo de monetização? | **Pendente.** | Gratuito, freemium ou assinatura não foram escolhidos. |
| DEC-011 | Haverá sincronização entre dispositivos? | **Decidida na entrevista:** sim, entre Android e iOS, no MVP. Esta resposta substitui a escolha anterior de armazenamento local sem sincronização. | Exige conta de usuário e estratégia de sincronização. A integração com contas bancárias continua fora do MVP. |
| DEC-012 | Quais dados podem aparecer em notificações na tela bloqueada? | **Pendente.** | Privacidade e exposição de dados ainda precisam de decisão. |
| DEC-013 | Qual será o fluxo de autenticação, recuperação e proteção da conta de usuário? | **Pendente.** A conta de usuário entra no MVP; método e critérios de segurança não foram definidos. | Afeta identidade, recuperação, suporte, segurança e privacidade. |
| DEC-014 | Bicos futuros podem ser cadastrados antes do trabalho, mesmo sem valor? | **Pendente.** | Não presumir cadastro antecipado ou valor obrigatório. |
| DEC-015 | Como definir disponível e projeção? | **Parcialmente decidida:** iniciar em zero e exibir saldo registrado no app, não saldo real completo. Reservas reduzem o disponível registrado. Fórmula e entradas previstas ainda pendentes. | Sem saldo inicial ou integração bancária, não prometer quanto existe de fato ou quanto pode ser gasto com segurança. Bicos não recebidos não entram na projeção. |
| DEC-016 | Como tratar datas e ocorrências recorrentes em casos-limite? | **Parcialmente decidida:** recorrências finitas e contínuas; edições perguntam o alcance, por padrão só a ocorrência escolhida; cancelamento para futuras e preserva histórico. | Regras para dias inexistentes no mês, atrasos, ocorrências não realizadas e pagamentos parciais ainda não foram definidas. |
| DEC-017 | Como tratar falhas, conflitos e garantias da sincronização offline? | **Pendente.** O fluxo desejado foi descrito, mas durabilidade da fila, conflitos, repetição, confirmação e viabilidade do ciclo de seis horas não foram validados. | Exige validação técnica e critérios de integridade antes da implementação. |
| DEC-018 | Lembretes, notificações e alertas de limite entram no MVP? | **Pendente.** Despesas e vencimentos foram incluídos; notificações, limites e exposição na tela bloqueada não foram confirmados. | Não tratar as prioridades atuais de RF-009, RF-010 e RF-012 como aprovação. |

## 4. Decisões de domínio registradas

- O segmento prioritário é uma hipótese de trabalho baseada no cenário descrito pelo responsável pelo produto: renda do estágio e renda complementar de bicos variáveis.
- O problema prioritário é evitar assumir compromissos contando com bicos ainda não realizados.
- Receitas só entram no total de recebidas quando a pessoa confirma que recebeu o pagamento. Trabalho realizado e pagamento pendente são estados distintos.
- Um bico possui data do trabalho e data prevista de recebimento. Após a data prevista sem confirmação, permanece pendente até a pessoa informar o que ocorreu.
- Bicos não recebidos são acompanhados à parte e não compõem a projeção confirmada até serem recebidos.
- Despesas podem ser finitas (por exemplo, 12 pagamentos mensais de R$ 70, vencendo no dia 1 a partir do próximo mês) ou contínuas. O valor pode ser alterado por ocorrência.
- “Conta de usuário” significa identidade para acesso ao aplicativo; “conta financeira” significa apenas uma etiqueta opcional de organização no MVP. Vinculação bancária fica para depois.
- O produto registra informações financeiras; não executa pagamentos ou transferências.

## 5. Registro de decisão

Os valores R$ 500, R$ 400 e R$ 370 e a reserva de R$ 340 são exemplos fornecidos na documentação inicial; não são limites padrão nem regras universais do produto.

Para cada nova decisão, registrar contexto, alternativas, critérios, impacto, resultado, responsável, data e documentos afetados. Manter identificadores existentes; novas questões recebem novos IDs.

## 6. Regra

Resultados confirmados na entrevista continuam em estado DRAFT até aprovação formal. Nenhuma pendência deve ser convertida em requisito obrigatório ou implementação por suposição.
