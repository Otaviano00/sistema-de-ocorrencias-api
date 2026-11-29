# Casos de uso estendidos

Cada seção corresponde a um caso do diagrama `casos-de-uso.md`. Os fluxos são
descritos em tabelas; operações internas são identificadas por não possuírem
endpoint HTTP público.

## UC01 - Autenticar usuário

| Campo | Descrição |
| --- | --- |
| Ator principal | Visitante |
| Objetivo | Obter token JWT para acessar operações protegidas. |
| Pré-condições | Existe uma conta cadastrada. |
| Pós-condições | O token identifica o usuário e seu papel. |
| Gatilho | `POST /auth/login` |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Envia email e senha. | Valida o DTO. |
| 2 | - | Busca o usuário pelo email. |
| 3 | - | Compara a senha com o hash. |
| 4 | - | Retorna token JWT. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | DTO inválido: HTTP 400. |
| E1 | Email ou senha incorretos: HTTP 401. |

## UC02 - Consultar ocorrências

| Campo | Descrição |
| --- | --- |
| Atores | Visitante ou cidadão |
| Objetivo | Obter marcadores de ocorrências para o mapa. |
| Pré-condições | API disponível. |
| Pós-condições | Nenhuma alteração é persistida. |
| Gatilho | `GET /occurrences` |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Solicita os marcadores. | Consulta ocorrências persistidas. |
| 2 | - | Seleciona somente id, latitude, longitude e status. |
| 3 | - | Retorna HTTP 200 com a lista. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Não há ocorrências: retorna uma lista vazia. |

## UC03 - Consultar detalhe da ocorrência

| Campo | Descrição |
| --- | --- |
| Atores | Visitante ou cidadão |
| Objetivo | Consultar informações de uma ocorrência selecionada. |
| Pré-condições | O identificador informado é válido. |
| Pós-condições | Nenhuma alteração é persistida. |
| Gatilho | `GET /occurrences/:id` |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Informa o identificador. | Valida o intervalo do id. |
| 2 | - | Busca ocorrência, categoria e região. |
| 3 | - | Retorna descrição, localização, status e foto. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Id inválido: HTTP 400. |
| E1 | Ocorrência inexistente: HTTP 404. |

## UC04 - Pré-validar registro da ocorrência

| Campo | Descrição |
| --- | --- |
| Ator principal | Cidadão autenticado |
| Atores secundários | Sistema de mapas |
| Objetivo | Confirmar categoria ativa e cobertura territorial. |
| Pré-condições | Token JWT válido. |
| Pós-condições | Retorna região, categoria e localização confirmadas. |
| Gatilho | `POST /occurrence-registration/preflight` |
| Relacionamentos | Inclui UC05 e UC06. |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Envia latitude, longitude e `categoryId`. | Valida os campos. |
| 2 | - | Executa UC06. |
| 3 | - | Executa UC05. |
| 4 | - | Retorna os dados confirmados. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Dados inválidos: HTTP 400. |
| E1 | Categoria inexistente: HTTP 404. |
| E2 | Categoria inativa: HTTP 400. |
| E3 | UC05 não confirma cobertura: HTTP 422 com motivo territorial. |

## UC05 - Verificar região atendida

| Campo | Descrição |
| --- | --- |
| Ator principal | Cidadão autenticado ou UC04 |
| Ator secundário | Sistema de mapas |
| Objetivo | Determinar se as coordenadas pertencem a uma região ativa. |
| Pré-condições | Coordenadas WGS84 válidas. |
| Pós-condições | Retorna região confirmada ou motivo do bloqueio. |
| Gatilho | `POST /regions/check` ou chamada interna por UC04. |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Informa latitude e longitude. | Solicita geocodificação reversa. |
| 2 | - | Obtém e normaliza bairro, município e estado. |
| 3 | - | Busca regiões com nome correspondente. |
| 4 | - | Confirma contexto geográfico e status ativo. |
| 5 | - | Retorna a região ou uma justificativa. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Coordenadas inválidas: HTTP 400. |
| A2 | Sem endereço: `LOCATION_NOT_FOUND`. |
| A3 | Bairro ausente ou contexto incompleto: `INCONCLUSIVE_NEIGHBORHOOD`. |
| A4 | Sem região ativa correspondente: `REGION_NOT_ATTENDED`. |
| E1 | Provedor indisponível: `EXTERNAL_FAILURE`. |

## UC06 - Selecionar categoria ativa

| Campo | Descrição |
| --- | --- |
| Ator principal | Cidadão autenticado ou UC04 |
| Objetivo | Obter uma categoria permitida para registro. |
| Pré-condições | Token válido quando usado como endpoint. |
| Pós-condições | Categoria ativa é selecionada. |
| Gatilho | `GET /categories/active` ou consulta interna por id. |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Solicita categorias disponíveis. | Consulta categorias ativas. |
| 2 | - | Ordena o resultado por nome. |
| 3 | Seleciona uma categoria, quando iniciado pela interface. | UC04 confirma o id. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Não há categorias ativas: retorna lista vazia. |
| E1 | Id inexistente em UC04: HTTP 404. |
| E2 | Categoria inativa em UC04: HTTP 400. |

## UC07 - Preparar dados da ocorrência

| Campo | Descrição |
| --- | --- |
| Ator principal | Fluxo consumidor interno |
| Objetivo | Produzir dados normalizados e confirmados antes da persistência. |
| Pré-condições | DTO possui título, descrição, categoria e coordenadas válidas. |
| Pós-condições | Retorna textos, ids confirmados, coordenadas e imagem opcional. |
| Gatilho | Chamada interna a `prepareOccurrence`; não existe endpoint público. |
| Relacionamentos | Inclui UC04. |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Chama o serviço com o DTO. | Executa UC04 novamente. |
| 2 | - | Remove espaços nas extremidades do título e descrição. |
| 3 | - | Combina ids territoriais confirmados. |
| 4 | - | Acrescenta a imagem opcional e retorna os dados preparados. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Imagem ausente: retorna os demais dados sem o campo. |
| E1 | DTO ou pré-validação inválidos: propaga o erro; não persiste. |

## UC08 - Criar monitoramento

| Campo | Descrição |
| --- | --- |
| Ator principal | Cidadão autenticado |
| Objetivo | Monitorar novas ocorrências por região, categoria ou ambos. |
| Pré-condições | Token válido. |
| Pós-condições | Monitoramento ativo associado ao usuário. |
| Gatilho | `POST /monitorings` |
| Relacionamentos | Estendido por UC10. |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Envia `regionId`, `categoryId` ou ambos. | Identifica o usuário. |
| 2 | - | Confirma que existe ao menos um critério. |
| 3 | - | Confirma região e categoria existentes e ativas. |
| 4 | - | Busca combinação duplicada. |
| 5 | - | Persiste o monitoramento. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Nenhum critério: HTTP 400. |
| E1 | Região ou categoria inexistente: HTTP 404. |
| E2 | Região ou categoria inativa: HTTP 400. |
| E3 | Combinação já ativa: HTTP 409. |

## UC09 - Consultar monitoramentos

| Campo | Descrição |
| --- | --- |
| Ator principal | Cidadão autenticado |
| Objetivo | Consultar monitoramentos ativos próprios. |
| Pré-condições | Token válido. |
| Pós-condições | Nenhuma alteração é persistida. |
| Gatilho | `GET /monitorings` ou `GET /monitorings/:id` |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Solicita todos os monitoramentos ou um id. | Identifica o usuário. |
| 2 | - | Filtra monitoramentos ativos do usuário. |
| 3 | - | Retorna os critérios de região e categoria. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Usuário sem monitoramentos: retorna lista vazia. |
| E1 | Id inexistente: HTTP 404. |
| E2 | Monitoramento pertence a outro usuário: HTTP 403. |

## UC10 - Notificar nova ocorrência

| Campo | Descrição |
| --- | --- |
| Ator principal | Fluxo consumidor após persistência |
| Atores secundários | Usuários monitorando e serviço de email |
| Objetivo | Avisar cada usuário compatível uma única vez. |
| Pré-condições | Nova ocorrência já foi persistida. |
| Pós-condições | Emails são enviados aos destinatários encontrados. |
| Gatilho | Chamada interna a `notifyOnNewOccurrence`; sem endpoint público. |
| Relacionamentos | Estende UC08. |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Fornece id, região, categoria e descrição. | Busca monitoramentos ativos por critérios. |
| 2 | - | Exige correspondência de região e categoria informadas. |
| 3 | - | Remove usuários repetidos. |
| 4 | - | Busca o email e envia uma notificação por usuário. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Nenhum monitoramento corresponde: encerra sem emails. |
| E1 | Consulta ou envio falha: propaga a falha ao chamador. |

## UC11 - Validar ocorrência

| Campo | Descrição |
| --- | --- |
| Ator principal | Moderador autenticado |
| Objetivo | Registrar a validação de uma ocorrência pendente. |
| Pré-condições | Ocorrência não concluída. |
| Pós-condições | `validated` passa a `true`; o status permanece `PENDING`. |
| Gatilho | `PATCH /occurrences/:id/validate` sem corpo |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Informa o id. | Valida token e papel `MODERATOR`. |
| 2 | - | Busca a ocorrência. |
| 3 | - | Verifica que não está concluída. |
| 4 | - | Define `validated: true`. |
| 5 | - | Retorna o registro completo. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Já validada: retorna o registro sem nova atualização. |
| E1 | Sem permissão: HTTP 401 ou 403. |
| E2 | Id inexistente: HTTP 404. |
| E3 | Ocorrência concluída: HTTP 409. |
| E4 | Corpo ou id inválido: HTTP 400. |

## UC12 - Concluir ocorrência

| Campo | Descrição |
| --- | --- |
| Ator principal | Moderador autenticado |
| Ator secundário | Serviço de email, opcional |
| Objetivo | Encerrar uma ocorrência pendente já validada. |
| Pré-condições | `PENDING` e `validated: true`. |
| Pós-condições | Status `CONCLUDED` e data de conclusão preenchida. |
| Gatilho | `PATCH /occurrences/:id/conclude` sem corpo |
| Relacionamentos | Estendido por UC15. |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Informa o id. | Valida token e papel. |
| 2 | - | Atualiza atomicamente ocorrência pendente e validada. |
| 3 | - | Recarrega o registro concluído. |
| 4 | - | Dispara UC15 em best-effort, se configurado. |
| 5 | - | Retorna a ocorrência completa. |

| Alternativa | Condição e resultado |
| --- | --- |
| E1 | Sem permissão: HTTP 401 ou 403. |
| E2 | Id inexistente: HTTP 404. |
| E3 | Não validada ou já concluída: HTTP 409. |
| E4 | Corpo ou id inválido: HTTP 400. |
| A1 | Notificação falha: conclusão permanece persistida. |

## UC13 - Gerenciar categorias

| Campo | Descrição |
| --- | --- |
| Ator principal | Administrador |
| Objetivo | Listar, criar ou renomear categorias. |
| Pré-condições | Papel `ADMIN` nas operações de escrita; listagem completa é pública. |
| Pós-condições | Uma categoria válida é criada ou alterada. |
| Gatilho | `GET/POST /categories` e `PATCH /categories/:id` |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Solicita listagem, criação ou alteração. | Autoriza a operação quando exigido. |
| 2 | Na escrita, informa nome. | Valida e remove espaços das extremidades. |
| 3 | - | Consulta ou persiste a categoria. |
| 4 | - | Retorna categorias ou o registro afetado. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Nome vazio, longo ou campo adicional: HTTP 400. |
| E1 | Usuário sem papel ADMIN: HTTP 401 ou 403. |
| E2 | Alteração de id inexistente: HTTP 404. |

## UC14 - Gerenciar regiões

| Campo | Descrição |
| --- | --- |
| Ator principal | Administrador |
| Ator secundário | Sistema de mapas para pesquisa |
| Objetivo | Pesquisar, ativar ou alterar o status das regiões atendidas. |
| Pré-condições | Papel `ADMIN` nas operações administrativas. |
| Pós-condições | A configuração regional atualizada orienta novas verificações. |
| Gatilho | `GET /regions/search`, `POST /regions`, `PATCH /regions/:id` |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Escolhe pesquisar, ativar ou alterar status. | Valida autorização e entrada. |
| 2 | Para pesquisa, informa termo com ao menos três caracteres. | Consulta bairros reconhecidos. |
| 3 | Para ativação, envia id do provedor e contexto geográfico. | Cria ou reativa a região. |
| 4 | Para alteração, informa id e `isActive`. | Atualiza o status sem remover ocorrências. |
| 5 | - | Retorna os candidatos ou a região afetada. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Consulta menor que três caracteres: HTTP 400. |
| A2 | Dados territoriais vazios: HTTP 400. |
| E1 | Usuário sem papel ADMIN: HTTP 401 ou 403. |
| E2 | Região inexistente na alteração: HTTP 404. |

## UC15 - Notificar conclusão

| Campo | Descrição |
| --- | --- |
| Ator principal | UC12 |
| Ator secundário | Serviço de email |
| Objetivo | Informar o autor sobre a conclusão, quando o notificador existir. |
| Pré-condições | A ocorrência foi concluída. |
| Pós-condições | Tentativa de notificação não altera a conclusão. |
| Gatilho | Chamada opcional a `notifyCompletion`; sem endpoint público. |
| Relacionamentos | Estende UC12. |

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | UC12 fornece autor e título. | Verifica se há notificador configurado. |
| 2 | - | Busca o email do autor. |
| 3 | - | Envia a mensagem ao serviço externo. |
| 4 | - | Ignora a promessa do envio na resposta da conclusão. |

| Alternativa | Condição e resultado |
| --- | --- |
| A1 | Notificador ausente: nenhuma notificação é disparada. |
| A2 | Envio falha: erro é absorvido e a ocorrência permanece concluída. |
