# Declaração do Problema

## 1. Identificação

- **Código:** PROD-002
- **Versão:** 0.1.0
- **Status:** DRAFT
- **Última atualização:** 2026-11-25

## 2. Problema principal

No cenário de referência, a pessoa recebe uma renda de estágio relativamente previsível e também faz bicos cuja renda depende de quanto trabalha nos fins de semana. A dificuldade prioritária é acompanhar compromissos sem assumir que um bico futuro ou ainda não pago já é dinheiro recebido.

## 3. Situação desejada

O usuário registra receitas, despesas e vencimentos manualmente ou por voz. A fala é transcrita e interpretada para propor um registro financeiro, com dados ausentes destacados e confirmação explícita antes de salvar.

O usuário consegue consultar o saldo registrado no aplicativo, despesas e estados de recebimento. Um bico só aumenta o total de receitas recebidas depois que a pessoa confirma que recebeu o pagamento. O valor não representa necessariamente todo o dinheiro real da pessoa, pois o MVP começa sem saldo inicial nem conexão bancária.

## 4. Evidências disponíveis

O cenário de renda de estágio combinado com bicos variáveis foi descrito pelo responsável pelo produto durante a entrevista. Também foram confirmados registro manual/por voz, despesas com vencimento, recorrências e reserva virtual.

Os valores R$ 500, R$ 400, R$ 370 e R$ 340 são exemplos anteriores, não regras ou limites padrão. O cenário descrito não constitui validação de mercado.

## 5. Hipóteses a validar

- A entrada por linguagem natural reduz a fricção em comparação com formulários tradicionais.
- A confirmação de dados extraídos gera confiança sem tornar o fluxo lento.
- Acompanhar renda recebida e compromissos pode ajudar a pessoa a evitar decisões baseadas em renda ainda não recebida.
- Um widget consultivo é utilizado com frequência.
- Alertas configuráveis são percebidos como úteis, desde que não sejam excessivos.

## 6. Riscos de interpretação

- “Saldo registrado no app” não representa necessariamente saldo bancário real; a fórmula de disponível/projeção segue pendente.
- Reserva virtual não é transferência nem dinheiro efetivamente separado.
- Despesa contínua e despesa parcelada são conceitos diferentes; regras de datas-limite ainda precisam de especificação.
- Conta de usuário e conta financeira são conceitos diferentes.
- Uma data falada pode ser ambígua.
- A informação extraída de fala pode estar incompleta ou fora do domínio financeiro.

O sistema deverá explicitar essas distinções na análise e nas regras de negócio.

## 7. Critérios de validação

Realizar entrevistas e testes de protótipo com pessoas do público pretendido. Validar frequência do problema, soluções atuais, confiança na interpretação automática e disposição para utilizar o produto.
