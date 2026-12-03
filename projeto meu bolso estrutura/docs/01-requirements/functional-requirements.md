# Requisitos Funcionais

## 1. Identificação

- **Código:** REQ-002
- **Versão:** 0.1.0
- **Status:** DRAFT
- **Última atualização:** 2026-11-25

## 2. Observação de escopo

Os requisitos abaixo constituem uma baseline candidata. Prioridades não significam aprovação. O recorte final do MVP depende das decisões em `../00-product/open-decisions.md`.

## 3. Requisitos

### RF-001 — Cadastrar receita
- **Descrição:** o sistema deve permitir que a pessoa registre manualmente uma receita com, no mínimo, descrição, valor, situação e informação temporal aplicável.
- **Prioridade proposta:** Must.
- **Aceite:** a pessoa consegue criar, revisar e consultar uma receita válida, distinguindo trabalho realizado de pagamento recebido quando aplicável.
- **Pendências:** definir campos obrigatórios, tratamento de valores previstos de renda previsível e demais estados. Bicos só entram no total de receitas recebidas após confirmação do recebimento.

### RF-002 — Cadastrar despesa
- **Descrição:** o sistema deve permitir registrar manualmente uma despesa com descrição, valor, vencimento ou data aplicável e situação. Deve suportar despesas parceladas com quantidade finita e despesas contínuas sem quantidade final definida.
- **Prioridade proposta:** Must.
- **Aceite:** a pessoa consegue consultar vencimentos e ocorrências. Cada ocorrência pode ter valor editado; ao editar, o sistema pergunta o alcance, usa a ocorrência atual como padrão e não altera ocorrências passadas. Cancelar uma série interrompe as futuras e preserva o histórico.
- **Pendências:** regras para datas inexistentes no mês, atrasos, ocorrências não realizadas, pagamento parcial e precisão de parcelamento.

### RF-003 — Consultar compromissos financeiros
- **Descrição:** o sistema deve apresentar receitas e despesas organizadas por período e situação.
- **Prioridade proposta:** Must.
- **Aceite:** a pessoa consegue distinguir itens vencidos, próximos, pagos/recebidos, pendentes e previstos, conforme estados aprovados. Registros aguardando sincronização aparecem em área separada.

### RF-004 — Consultar visão financeira
- **Descrição:** o sistema deve apresentar indicadores calculados a partir dos registros do aplicativo. O registro começa em zero, sem exigir saldo inicial.
- **Prioridade proposta:** Must.
- **Aceite:** a interface identifica o total como saldo registrado no aplicativo, que não necessariamente representa todo o dinheiro real da pessoa. Reserva virtual reduz o disponível registrado, sem alterar entrada recebida ou movimentar dinheiro.
- **Pendência:** fórmula do disponível e projeção, forma de incluir entradas previsíveis, período, premissas e avisos para evitar interpretação como saldo bancário real. Bicos não recebidos não entram na projeção confirmada.

### RF-005 — Inserir informação por texto
- **Descrição:** o sistema deve permitir que o usuário descreva uma movimentação ou compromisso em linguagem natural.
- **Prioridade proposta:** Must.
- **Aceite:** texto é recebido e convertido em proposta estruturada ou encaminhado para preenchimento assistido.

### RF-006 — Inserir informação por voz
- **Descrição:** o sistema deve permitir capturar fala do usuário e convertê-la em texto para interpretação.
- **Prioridade proposta:** Must para o escopo definido na entrevista; tecnologia e viabilidade continuam pendentes.
- **Aceite:** a pessoa pode falar livremente; a fala é transcrita e conteúdo financeiro pode gerar proposta estruturada. Fala fora do domínio financeiro recebe explicação e opção de nova tentativa; informação financeira incompleta gera proposta com campos ausentes destacados.
- **Pendências:** permissões, idiomas, ruído, serviço de transcrição/interpretação, processamento local/remoto, retenção de áudio e tratamento de falhas.

### RF-007 — Apresentar proposta de registro
- **Descrição:** informações extraídas de texto ou voz devem ser apresentadas em formato estruturado antes da persistência.
- **Prioridade proposta:** Must.
- **Aceite:** a pessoa visualiza campos extraídos, campos ausentes e ambiguidades, e pode editar ou cancelar a proposta. Informação ausente não deve ser inventada.

### RF-008 — Confirmar registro
- **Descrição:** o sistema deve exigir ação explícita do usuário para efetivar uma proposta financeira gerada por interpretação automática.
- **Prioridade proposta:** Must.
- **Aceite:** proposta não confirmada não altera os registros financeiros.

### RF-009 — Configurar lembrete por vencimento
- **Descrição:** o usuário deve poder configurar antecedência de lembrete para um compromisso.
- **Prioridade proposta:** Must na baseline anterior; inclusão no MVP ainda pendente (DEC-018).
- **Aceite:** lembrete é agendado conforme data, antecedência e permissões disponíveis; falhas de entrega devem ser tratadas sem afirmar garantia absoluta.

### RF-010 — Configurar limites de saldo
- **Descrição:** o usuário deve poder definir limites financeiros que, quando atingidos segundo uma métrica claramente definida, gerem alerta.
- **Prioridade proposta:** Should na baseline anterior; inclusão no MVP ainda pendente (DEC-018).
- **Aceite:** sistema compara a métrica configurada com o limite e aplica as preferências de notificação.
- **Pendência:** definir qual saldo será monitorado e como evitar alertas repetidos.

### RF-011 — Consultar dashboard
- **Descrição:** o sistema deve disponibilizar uma tela inicial com visão resumida das informações prioritárias.
- **Prioridade proposta:** Must.
- **Aceite:** indicadores, compromissos e ações principais são acessíveis em interface mobile.

### RF-012 — Configurar preferências de notificação
- **Descrição:** o usuário deve poder habilitar, desabilitar e configurar categorias de alertas.
- **Prioridade proposta:** Must na baseline anterior; inclusão no MVP ainda pendente (DEC-018).
- **Aceite:** preferências são respeitadas pelo mecanismo de notificação, dentro das permissões do sistema operacional.

### RF-013 — Consultar widget
- **Descrição:** em fase compatível com a plataforma escolhida, o sistema poderá oferecer widget com resumo financeiro.
- **Prioridade proposta:** Could / fase posterior.
- **Aceite:** widget exibe somente informações permitidas, indica a atualização quando relevante e permite abrir o aplicativo.
- **Pendência:** plataforma e conjunto de dados exibidos.

### RF-014 — Importar arquivos financeiros
- **Descrição:** o sistema poderá importar dados de arquivos tabulares, mediante mapeamento, validação e prévia.
- **Prioridade proposta:** Should / fase posterior.
- **Aceite:** nenhum lote é persistido sem prévia e confirmação; erros por linha são identificáveis.
- **Pendência:** formatos, tamanho, limites e duplicidade.

### RF-015 — Extrair dados de imagens/documentos
- **Descrição:** o sistema poderá extrair informações de imagens ou documentos e gerar uma proposta revisável.
- **Prioridade proposta:** Could / fase posterior.
- **Aceite:** origem e incertezas da extração são apresentadas; nenhum registro financeiro é salvo sem confirmação.

### RF-016 — Editar e cancelar proposta
- **Descrição:** o usuário deve poder corrigir ou descartar uma proposta antes da confirmação.
- **Prioridade proposta:** Must.
- **Aceite:** descartar proposta não cria movimentação; editar atualiza a prévia.

### RF-017 — Consultar histórico de registros
- **Descrição:** o sistema deve permitir consultar registros anteriores e seus estados.
- **Prioridade proposta:** Must.
- **Aceite:** usuário consegue localizar registros por período e informações disponíveis.

### RF-018 — Criar conta de usuário e sincronizar dados
- **Descrição:** o produto deve permitir conta de usuário e disponibilizar os registros da mesma pessoa em Android e iOS por sincronização.
- **Prioridade proposta:** Must para o escopo definido na entrevista.
- **Aceite:** registros sincronizados de uma conta são acessíveis nas plataformas suportadas e isolados de outros usuários.
- **Pendências:** método de autenticação, recuperação, segurança, autorização, exclusão de conta e critérios de sincronização.

### RF-019 — Operar com conectividade intermitente
- **Descrição:** o aplicativo deve permitir consultar o último conjunto sincronizado e registrar dados offline em uma fila local.
- **Prioridade proposta:** Must para o fluxo definido na entrevista.
- **Aceite:** registros offline aparecem separadamente como aguardando sincronização e não alteram totais sincronizados até confirmação do servidor. A sincronização é tentada ao recuperar conectividade e ao abrir o aplicativo online; atualização periódica desejada a cada seis horas.
- **Pendências:** durabilidade da fila, falhas, duplicidade, conflitos, indicação de atualização e viabilidade de execução periódica em segundo plano.

### RF-020 — Associar conta financeira opcional
- **Descrição:** a pessoa pode associar opcionalmente uma etiqueta de conta financeira a um registro, sem exigir contas configuradas.
- **Prioridade proposta:** Must para a opção de organização definida na entrevista.
- **Aceite:** registros sem etiqueta continuam válidos; consultas financeiras permanecem consolidadas e não mostram saldo individual por conta.
- **Pendências:** campos, edição da etiqueta e tratamento de registros associados a etiquetas removidas.

### RF-021 — Criar reserva virtual
- **Descrição:** a pessoa pode marcar um valor como reservado sem iniciar transferência ou movimentação financeira.
- **Prioridade proposta:** Must para o escopo definido na entrevista.
- **Aceite:** reserva reduz o disponível registrado, mas não altera o total de receitas recebidas nem representa saldo separado em conta bancária.
- **Pendências:** fórmula completa do disponível, ciclo de vida, edição e liberação da reserva.

## 4. Requisitos ainda não especificados

- Detalhes de autenticação e recuperação de conta.
- Exclusão e exportação de dados.
- Cadastro antecipado de bicos sem valor (DEC-014).
- Regras de projeção e definição completa do disponível (DEC-015).
- Casos-limite de recorrência e datas (DEC-016).
- Política de resolução de falhas e conflitos de sincronização (DEC-017).
- Inclusão de lembretes, alertas e notificações no MVP (DEC-018).
- Importação de arquivos, widget, monetização e processamento técnico da voz.
- Suporte a múltiplos saldos financeiros e integração bancária; esta última foi adiada.
- Transferências entre contas.
- Estornos e correções.
- Anexos e comprovantes.
- Compartilhamento familiar.
- Relatórios e filtros avançados.

Esses itens não devem ser presumidos como incluídos.
