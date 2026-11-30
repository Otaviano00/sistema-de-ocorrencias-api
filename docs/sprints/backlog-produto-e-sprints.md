# Backlog de produto e backlogs das sprints


## Documento relacionado

- [Lista consolidada de tarefas](lista-de-tarefas.md), com o estado das tasks BE/FE.

## Critério de estado

- **Concluída**: requisitos BE e FE implementados e issues administrativas fechadas.
- **Implementada, issue aberta**: comportamento integrado em `dev`/PR mesclado, mas a issue ainda não foi fechada no GitHub.
- **Parcial**: apenas uma camada está implementada ou faltam critérios de integração.
- **Aberta/não implementada**: não há evidência de implementação integrada.

## Backlog de produto

Objetivo do produto: permitir que cidadãos registrem, consultem e acompanhem ocorrências urbanas georreferenciadas; moderadores validem conteúdos; administradores gerenciem categorias, regiões, estatísticas e relatórios.

| Prioridade | História | Etapa | Estado em 2026-11-30 | API | Backend | Frontend |
|---|---|---|---|---|---|---|
| P0 | Cadastrar e modificar categorias | E1 | Implementada | [#13](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/13) fechada | [#49](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/49) fechada | [#4](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/4) fechada |
| P0 | Definir as regiões atendidas | E1 | Implementada | [#20](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/20) fechada | [#50](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/50) fechada | [#5](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/5) fechada |
| P0 | Obter a localização atual | E1 | Implementada | [#21](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/21) fechada | Somente FE | [#6](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/6) fechada |
| P0 | Verificar o bairro do registro | E1 | Implementada | [#22](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/22) fechada | [#51](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/51) fechada | [#7](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/7) fechada |
| P0 | Verificar a região e escolher a categoria | E1 | Implementada | [#23](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/23) fechada | [#52](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/52) fechada | [#8](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/8) fechada |
| P0 | Preencher os dados da ocorrência | E1 | Implementada e encerrada | [#24](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/24) fechada | [#53](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/53) fechada, incluindo multipart | [#9](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/9) fechada |
| P0 | Confirmar o registro | E1 | Implementada | [#25](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/25) fechada | [#54](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/54) fechada | [#10](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/10) fechada |
| P0 | Visualizar ocorrências no mapa | E1 | Implementada | [#26](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/26) fechada | [#55](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/55) fechada | [#11](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/11) fechada |
| P0 | Consultar os detalhes de uma ocorrência | E1 | Implementada | [#27](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/27) fechada | [#56](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/56) fechada | [#12](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/12) fechada |
| P0 | Validar uma ocorrência | E1 | Implementada | [#28](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/28) fechada | [#57](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/57) fechada | [#13](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/13) fechada |
| P0 | Concluir uma ocorrência validada | E1 | Implementada | [#29](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/29) fechada | [#58](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/58) fechada | [#14](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/14) fechada |
| P1 | Acompanhar uma ocorrência | E2 | Implementada | [#30](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/30) fechada | [#59](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/59) fechada | [#15](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/15) fechada |
| P1 | Receber a notificação de conclusão | E2 | Parcial | [#31](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/31) aberta | [#60](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/60) aberta | [#16](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/16) aberta |
| P1 | Encerrar o acompanhamento | E2 | Implementada | [#32](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/32) fechada | [#61](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/61) fechada | [#17](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/17) fechada |
| P1 | Configurar um monitoramento | E1 | Implementada e encerrada | [#33](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/33) fechada | [#62](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/62) fechada | [#18](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/18) fechada |
| P1 | Receber notificações de novas ocorrências | E1 | Parcial/fechamento pendente | [#34](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/34) aberta | [#63](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/63) fechada | [#19](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/19) integrada apenas no consumo/área de monitoramentos; evidência E2E ainda pendente |
| P1 | Escolher o acompanhamento individual | E2 | Parcial | [#35](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/35) aberta | [#64](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/64) aberta | [#20](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/20) aberta |
| P1 | Cancelar um monitoramento | E2 | Implementada | [#36](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/36) fechada | [#65](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/65) fechada | [#21](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/21) fechada |
| P1 | Confirmar/excluir conteúdo inadequado | E2 | Parcial: tasks FE fechadas, API/integração pendente | [#37](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/37), [#38](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/38) abertas | [#66](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/66) aberta | [#22](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/22), [#23](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/23) fechadas |
| P1 | Editar uma ocorrência pendente | E2 | Parcial: task FE fechada, API pendente | [#39](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/39) aberta | [#67](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/67) aberta | [#24](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/24) fechada |
| P1 | Consultar o resultado definitivo do acompanhamento | E2 | Parcial: task FE fechada, API pendente | [#40](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/40) aberta | [#68](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/68) aberta | [#25](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/25) fechada |
| P2 | Consultar estatísticas | E3 | Implementada e encerrada | [#41](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/41) fechada | [#69](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/69) fechada | [#26](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/26) fechada |
| P2 | Filtrar e atualizar as estatísticas | E3 | Implementada e encerrada | [#42](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/42) fechada | [#70](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/70) fechada | [#27](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/27) fechada |
| P2 | Desativar categorias | E3 | Implementada e encerrada | [#43](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/43) fechada | [#71](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/71) fechada; PATCH `isActive` integrado | [#28](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/28) fechada; toggle pelo label de status |
| P2 | Excluir categorias sem ocorrências vinculadas | E3 | Parcial: task FE fechada, API pendente | [#44](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/44) aberta | [#72](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/72) aberta | [#29](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/29) fechada |
| P2 | Desativar regiões preservando os registros | E3 | Implementada e encerrada | [#45](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/45) fechada | [#73](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/73) fechada | [#30](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/30) fechada |
| P2 | Consultar ocorrências com filtros administrativos | E3 | Não implementada | [#46](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/46) aberta | [#74](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/74) aberta | [#31](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/31) aberta |
| P2 | Gerar relatório em PDF | E3 | Parcial: task FE fechada, API pendente | [#47](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/47) aberta | [#75](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/75) aberta | [#32](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/32) fechada |
| P2 | Usar somente dados de ocorrências nos relatórios | E3 | Parcial: task FE fechada, API/início de relatório pendente | [#48](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/48) aberta | [#76](https://github.com/Otaviano00/sistema-de-ocorrencias-api/issues/76) aberta | [#33](https://github.com/Otaviano00/sistema-de-ocorrencias-web/issues/33) fechada |

## Resumo por etapa

| Etapa | Histórias/tarefas | Estado atual |
|---|---:|---|
| E0 | 7 tasks de base | Concluída |
| E1 | 13 histórias | Implementação principal concluída; histórias e tasks BE/FE fechadas administrativamente |
| E2 | 9 histórias | Parcial: acompanhamento, encerramento e cancelamento encerrados; notificação de conclusão, edição, exclusão e acompanhamento individual pendentes |
| E3 | 8 histórias | Parcial: HU05.1, HU05.2, HU06.2 e HU07.3 encerradas; exclusão e relatórios administrativos pendentes |
| E4 | 2 tasks de entrega | Planejada/aberta |

## Backlogs prioritários remanescentes

1. FE #16 / BE #60: notificação de conclusão.
2. FE #20 / BE #64: acompanhamento individual.
3. FE #23 / BE #66 e FE #22: exclusão de conteúdo inadequado.
4. FE #24 / BE #67: edição de ocorrência pendente.
5. FE #25 / BE #68: resultado definitivo do acompanhamento.
6. FE #29 / BE #72: exclusão segura de categoria.
7. FE #31 / BE #74: filtros administrativos.
8. FE #32/#33 e BE #75/#76: relatórios.

## Critérios de conclusão comuns

- Todas as tasks obrigatórias BE e FE da história estão integradas.
- Testes, lint, build e integração passam.
- O comportamento foi demonstrado no sistema integrado.
- Dependências externas foram atendidas.
- A issue contém evidências e foi fechada administrativamente.
