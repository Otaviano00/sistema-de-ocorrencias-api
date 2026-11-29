# Planejamento das sprints

> Baseado nos milestones e issues do GitHub em 2026-11-29. E1 permanece em andamento; E2 e E3 dependem do avanço das integrações FE/BE.

## E0 - Preparação técnica concluída

A base do produto foi concluída: contratos, API/autenticação, frontend/sessão,
integracões de mapas e e-mail e automações de CI. O acompanhamento detalhado das
sete tasks está em [lista-de-tarefas.md](lista-de-tarefas.md#e0).

## Sprint atual recomendada: E1 - Fluxo principal

**Objetivo:** concluir a integração do fluxo de cadastro até consulta e moderação, incluindo as notificações de monitoramento.

### Ordem de execução

1. Concluir `[HU01.1]`, `[HU01.2]`, `[HU01.3]` e `[HU01.4]` de ponta a ponta.
2. Completar mapa e detalhes de ocorrência em `[HU02.1]` e `[HU02.2]`.
3. Integrar validação e conclusão do moderador em `[HU10.1]` e `[HU10.3]`.
4. Concluir monitoramentos e notificações em `[HU04.1]` e `[HU04.2]`.
5. Executar testes integrados BE/FE e registrar evidências nas issues das histórias.

### Itens selecionados

| Prioridade | História | Situação | Responsável | Próxima ação |
|---|---|---|---|---|
| P0 | [HU01.1](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/21) - Obter a localização atual | Tarefas abertas: [HU01.1-FE] | @Otaviano00 | Concluir tarefas BE/FE abertas e demonstrar integração |
| P0 | [HU07.2](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/22) - Verificar o bairro do registro | Tarefas abertas: [HU07.2-FE] | @CaioCord987 | Continuar execução e fechar integração com revisão/testes |
| P0 | [HU01.2](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/23) - Verificar a região e escolher a categoria | Tarefas abertas: [HU01.2-FE] | @CaioCord987 | Continuar execução e fechar integração com revisão/testes |
| P0 | [HU01.3](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/24) - Preencher os dados da ocorrência | Tarefas abertas: [HU01.3-BE], [HU01.3-FE] | Não atribuído | Concluir tarefas BE/FE abertas e demonstrar integração |
| P0 | [HU01.4](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/25) - Confirmar o registro | Tarefas abertas: [HU01.4-FE] | Não atribuído | Concluir tarefas BE/FE abertas e demonstrar integração |
| P0 | [HU02.1](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/26) - Visualizar ocorrências no mapa | Tarefas abertas: [HU02.1-BE], [HU02.1-FE] | @victorFreitaas | Concluir tarefas BE/FE abertas e demonstrar integração |
| P0 | [HU02.2](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/27) - Consultar os detalhes de uma ocorrência | Tarefas abertas: [HU02.2-BE], [HU02.2-FE] | @victorFreitaas | Concluir tarefas BE/FE abertas e demonstrar integração |
| P0 | [HU10.1](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/28) - Validar uma ocorrência | Tarefas abertas: [HU10.1-FE] | Não atribuído | Concluir tarefas BE/FE abertas e demonstrar integração |
| P0 | [HU10.3](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/29) - Concluir uma ocorrência validada | Tarefas abertas: [HU10.3-FE] | Não atribuído | Concluir tarefas BE/FE abertas e demonstrar integração |
| P1 | [HU04.1](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/33) - Configurar um monitoramento | Tarefas abertas: [HU04.1-FE] | Não atribuído | Concluir tarefas BE/FE abertas e demonstrar integração |
| P1 | [HU04.2](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/34) - Receber notificações de novas ocorrências | Tarefas abertas: [HU04.2-FE] | Não atribuído | Concluir tarefas BE/FE abertas e demonstrar integração |

### Definition of Done da sprint

- [ ] Tasks BE e FE concluídas para cada história selecionada.
- [ ] Cobertura de código mantida acima de 80%.
- [ ] CI verde nos dois repositórios.
- [ ] Fluxos demonstrados no frontend integrado com a API.
- [ ] Swagger/Compodoc e documentação atualizados.
- [ ] Issues das histórias atualizadas com PRs e evidências.
- [ ] Backlog reordenado conforme impedimentos reais.

## Próximas sprints

### E2 - Acompanhamento e moderação

Planejada; só iniciar após estabilizar E1. Sequência recomendada: HU03.1 -> HU03.2 -> HU03.3; HU04.3 -> HU04.4; HU09.1 -> HU09.2; HU10.2 -> HU10.4.

### E3 - Administração e análise

Sequência recomendada: HU05.1 -> HU05.2; HU06.2 -> HU06.3; HU07.3; HU08.1 -> HU08.2 -> HU08.3.

### E4 - Entrega integrada

Executar a demonstração ponta a ponta, revisar requisitos, documentação, CI/CD e evidências das HUs. Issues centrais: [ENTREGA-BE](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/19) e [ENTREGA-FE](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/3).

## Riscos e impedimentos conhecidos

- Histórias permanecem abertas mesmo quando a task BE está concluída, pois falta aceite integrado e/ou task FE.
- Várias tasks abertas não possuem responsável, o que pode impedir foco e conclusão previsível.
- E2 depende do contrato de detalhes, edição, acompanhamento e notificação de conclusão.
- E3 depende dos dados consistentes de E1 e das regras de manutenção de E2.
- Não há datas ou story points nos milestones atuais; a capacidade do time precisa ser definida na cerimônia.
