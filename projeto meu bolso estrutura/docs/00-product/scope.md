# Escopo e Fronteiras do Produto

## 1. Identificação

- **Código:** PROD-003
- **Versão:** 0.1.0
- **Status:** DRAFT
- **Última atualização:** 2026-11-25

## 2. Objetivo

Separar o núcleo que precisa ser investigado para o primeiro MVP das capacidades que devem permanecer como possibilidades futuras.

## 3. Núcleo definido na entrevista — ainda DRAFT

As decisões abaixo foram confirmadas na entrevista, mas esta documentação permanece DRAFT e o pacote ainda não está aprovado.

- Registrar manualmente receitas e despesas, incluindo despesas com vencimento.
- Acompanhar despesas finitas e contínuas; permitir ajuste do valor por ocorrência, perguntar o alcance de uma edição e preservar ocorrências passadas ao cancelar uma série.
- Incluir reservas virtuais que reduzem o disponível registrado, sem movimentar dinheiro.
- Permitir etiquetas de conta financeira opcionais, mantendo totais consolidados e sem saldo separado.
- Incluir entrada por voz: transcrever, interpretar dados financeiros, mostrar proposta revisável e exigir confirmação antes de gravar.
- Para fala fora do domínio financeiro, explicar que não foi identificado um registro financeiro e permitir nova tentativa; para informação incompleta, mostrar os campos ausentes na proposta.
- Lançar para Android e iOS, com conta de usuário e sincronização entre dispositivos.
- Permitir consulta offline do último conjunto sincronizado e manter novos registros offline em área separada até sincronização; eles não alteram totais sincronizados enquanto pendentes.
- Exibir o total como saldo registrado no app, iniciado em zero, não como saldo real completo da pessoa.
- Contabilizar renda como recebida somente após confirmação de recebimento. Bicos não recebidos não entram na projeção confirmada.

O lançamento simultâneo em Android e iOS, conta/sincronização, voz e operação offline aumenta significativamente o escopo. Viabilidade, segurança, privacidade e critérios de aceitação ainda precisam ser especificados.

## 4. Capacidades para fases posteriores ou decisões pendentes

- Vinculação a contas bancárias ou importação automática de transações.
- Importação de CSV, XLSX, PDFs ou imagens; formatos e prioridade não decididos.
- Widget de consulta rápida; prioridade e conteúdo não decididos.
- Agenda pessoal, metas e projetos pessoais.
- Monetização.
- Lembretes, limites e alertas: inclusão no MVP ainda não confirmada.
- Tecnologias, serviço e políticas de retenção para transcrição/interpretação por IA.
- Regras de recuperação de conta, segurança, sincronização em falhas e conflitos.

A ordem deverá ser definida por valor, risco, custo e validação técnica. A sincronização periódica a cada seis horas é uma expectativa a validar, não uma garantia aprovada.

## 5. Fora do escopo inicial, salvo decisão posterior

- Iniciar pagamentos ou transferências.
- Vinculação bancária e acesso automático a dados bancários no MVP.
- Recomendação de investimento individualizada.
- Declarações fiscais ou contabilidade profissional.
- Automação de movimentações financeiras.
- Gestão empresarial completa.

## 6. Critérios para incluir uma funcionalidade no MVP

Uma funcionalidade só deverá entrar no MVP se:
1. Resolver diretamente o problema prioritário.
2. Possuir requisito e critérios de aceite claros.
3. Tiver regras de negócio definidas.
4. Tiver riscos de segurança e privacidade avaliados.
5. For viável dentro do prazo e capacidade do projeto.
6. Não existir alternativa mais simples para validar a hipótese.

## 7. Regra de mudança de escopo

Toda inclusão deverá registrar justificativa, benefício esperado, impacto em requisitos, regras, UX, arquitetura, dados, testes e cronograma.
