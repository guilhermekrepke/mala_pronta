# Glossário Inicial do Domínio

## 1. Identificação

- **Código:** DOM-001
- **Versão:** 0.1.0
- **Status:** DRAFT
- **Última atualização:** 2026-11-25

## 2. Termos

### Receita
Valor registrado como entrada financeira. O estado deve diferenciar trabalho realizado, pagamento pendente e recebimento confirmado. Uma receita só compõe o total recebido quando a pessoa confirma que recebeu o valor.

### Bico
Trabalho complementar cuja realização, valor ou data de recebimento pode variar. A data do trabalho e a data prevista de recebimento são distintas. Bicos ainda não recebidos não compõem o total de receitas recebidas nem a projeção confirmada.

### Despesa
Valor que representa saída financeira ou obrigação. Deve possuir estado que diferencie previsão, vencimento e pagamento.

### Compromisso financeiro
Obrigação ou entrada esperada associada a valor e referência temporal.

### Movimentação
Registro de alteração efetiva em uma conta ou posição financeira. A definição exata depende da modelagem aprovada.

### Saldo registrado no aplicativo
Total calculado somente a partir de registros feitos no aplicativo, iniciado em zero no MVP. Não representa necessariamente todo o dinheiro real da pessoa, pois não há saldo inicial obrigatório nem integração bancária.

### Saldo disponível
Indicador ainda pendente de fórmula completa. A decisão atual é que reservas virtuais reduzem o disponível registrado, sem alterar o saldo registrado como recebido ou representar dinheiro bancário efetivamente separado.

### Saldo projetado
Estimativa calculada para uma data futura com base em entradas e compromissos explicitamente incluídos segundo regras aprovadas. Sua fórmula e o tratamento de entradas futuras previsíveis ainda estão pendentes. Bicos não recebidos não entram na projeção definida na entrevista.

### Reserva
Valor virtual que a pessoa marca como reservado e que reduz o disponível registrado. Não representa transferência ou dinheiro efetivamente separado em uma conta bancária.

### Despesa parcelada
Despesa com quantidade finita de ocorrências, como doze pagamentos mensais de valor previsto. Cada ocorrência pode ser ajustada; alterações futuras não devem modificar ocorrências passadas.

### Despesa contínua
Despesa recorrente sem quantidade final definida. Pode ter um valor padrão e valor específico por ocorrência. Cancelar a série interrompe ocorrências futuras e preserva o histórico.

### Conta de usuário
Identidade usada para autenticação e acesso ao aplicativo. No escopo decidido para o MVP, os dados dessa pessoa sincronizam entre Android e iOS. Método de autenticação e recuperação ainda estão pendentes.

### Conta financeira
Etiqueta opcional para organizar onde uma receita ou despesa ocorreu. No MVP, não representa integração bancária nem possui saldo individual; os totais permanecem consolidados.

### Registro aguardando sincronização
Registro criado sem conexão, mantido separadamente até confirmação do servidor. Não altera os totais sincronizados enquanto estiver pendente.

### Limite de alerta
Valor configurado pelo usuário para gerar aviso quando uma métrica financeira definida alcançar determinada condição.

### Interpretação de fala
Transcrição e interpretação de fala que pode produzir proposta de registro financeiro revisável. A tecnologia e o processamento local/remoto ainda não foram escolhidos.

### Proposta de registro
Resultado ainda não persistido de uma interpretação ou importação, aguardando revisão, confirmação ou descarte.

### Widget
Componente fornecido pelo sistema operacional para consulta resumida sem abrir o aplicativo. Capacidades variam por plataforma.

### Lembrete
Aviso associado a uma data ou condição, sujeito a permissões e políticas do sistema operacional.

## 3. Termos que não devem ser usados como sinônimos

- Receita prevista ≠ receita recebida.
- Trabalho realizado ≠ pagamento recebido.
- Despesa prevista ≠ despesa paga.
- Reserva planejada ≠ transferência bancária.
- Saldo registrado no aplicativo ≠ saldo real completo.
- Saldo disponível ≠ saldo registrado; a fórmula do primeiro permanece pendente.
- Interpretação da IA ≠ dado confirmado.
- Widget ≠ notificação.
- Conta de usuário ≠ conta financeira.
- Despesa parcelada ≠ despesa contínua.

## 4. Governança

Novos termos devem ser incluídos aqui quando usados em requisitos, regras, API ou modelo de dados. Definições conflitantes devem ser resolvidas antes da implementação.
