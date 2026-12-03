# Requisitos Não Funcionais

## 1. Identificação

- **Código:** REQ-003
- **Versão:** 0.1.0
- **Status:** DRAFT
- **Última atualização:** 2026-11-25

## 2. Objetivo

Estabelecer atributos de qualidade e restrições que deverão ser refinados em critérios mensuráveis antes da implementação.

## 3. Requisitos propostos

### RNF-001 — Mobile First
A experiência deve ser projetada inicialmente para dispositivos móveis, incluindo navegação, formulários, feedback, acessibilidade e estados de interface.

### RNF-002 — Usabilidade
Fluxos frequentes devem minimizar etapas e entrada manual, sem remover informações necessárias para compreensão e confirmação.

### RNF-003 — Acessibilidade
Contraste, tamanho de texto, rótulos, foco, leitores de tela e áreas de toque deverão ser considerados e testados.

### RNF-004 — Segurança
Dados financeiros e pessoais devem ser protegidos em trânsito e em repouso, com controle de acesso e gestão segura de credenciais. A conta de usuário entra no MVP; mecanismo, critérios mensuráveis e processo de recuperação ainda precisam ser especificados.

### RNF-005 — Isolamento de dados
Um usuário não poderá consultar ou alterar dados pertencentes a outro usuário, inclusive por manipulação de identificadores.

### RNF-006 — Privacidade
Coleta, processamento, retenção, compartilhamento e exclusão de dados deverão ser documentados e compatíveis com a legislação aplicável, incluindo a LGPD quando aplicável.

### RNF-007 — Integridade financeira
Valores monetários não devem depender de ponto flutuante binário para cálculos financeiros. Precisão, arredondamento e moeda devem ser definidos explicitamente.

### RNF-008 — Auditabilidade
Operações relevantes devem permitir identificar o que ocorreu, quando ocorreu e qual ator ou processo iniciou a ação, respeitando minimização de dados.

### RNF-009 — Resiliência
Falhas de rede, sincronização ou serviços de IA não devem produzir registros parciais silenciosos. Registros offline devem permanecer identificados como pendentes até confirmação de sincronização.

### RNF-010 — Observabilidade
Falhas técnicas devem ser registradas de forma útil para diagnóstico, sem expor segredos ou conteúdo financeiro desnecessário em logs.

### RNF-011 — Desempenho
Tempos-alvo de abertura, consulta, processamento e sincronização deverão ser definidos após escolha da arquitetura e testes em dispositivos representativos. A atualização periódica desejada a cada seis horas e seus gatilhos imediatos ainda dependem de validação de viabilidade, sobretudo em segundo plano.

### RNF-012 — Compatibilidade
Versões mínimas de sistema operacional e dispositivos suportados deverão ser definidas antes do desenvolvimento.

### RNF-013 — Manutenibilidade
Módulos, contratos, regras e decisões técnicas devem ser documentados e testáveis.

### RNF-014 — Transparência da IA
O sistema deve diferenciar dado fornecido, dado extraído, inferência e informação ainda não confirmada.

### RNF-015 — Segurança de notificações
O usuário deve poder controlar a exposição de informações sensíveis em notificações e widgets.

## 4. Métricas ainda pendentes

- Tempo máximo de resposta para operações comuns.
- Disponibilidade esperada.
- Tempo de recuperação.
- Política de backup e retenção.
- Cobertura mínima de testes.
- Dispositivos e versões suportados.
- Limites de tamanho de arquivos.
- Limites de consumo/custo de IA.
- Critérios de durabilidade da fila offline e de resolução de conflitos.
- Tempo máximo aceitável desde a última sincronização e forma de comunicar dados desatualizados.
- Critérios de segurança para conta, autenticação, recuperação e retenção de áudio/transcrição.

Não definir números sem decisão e evidência técnica.
