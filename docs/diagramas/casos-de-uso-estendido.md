# Casos de uso estendidos

Cada caso segue o formato do material da disciplina: identificação, atores,
importância, referências, pré-condições, fluxos, pós-condições, pontos de extensão,
inclusões e requisitos de interface.

## UC01 - Autenticar usuário

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Autenticar usuário |
| **Descrição** | Permitir que um visitante obtenha acesso autenticado. |
| **Atores** | Visitante. |
| **Tipo** | Primário: processo essencial para operações protegidas. |
| **Referências** | HU01, HU04, HU06, HU07, HU10; `POST /auth/login`. |
| **Pré-condições** | Existe uma conta cadastrada e a API está disponível. |
| **Fluxo principal** | 1. Visitante envia email e senha. 2. Sistema valida o DTO. 3. Sistema localiza a conta. 4. Sistema compara a senha. 5. Sistema devolve token JWT. |
| **Fluxos alternativos** | A1: se os dados forem válidos e a conta existir, retorna token e papel do usuário. |
| **Fluxos não típicos** | E1: DTO inválido retorna 400. E2: email ou senha incorretos retornam 401. |
| **Pós-condições** | O token identifica o usuário e seu papel. |
| **Pontos de extensão** | Nenhum. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | HTTP JSON; campos `email` e `password`; resposta com token. |

## UC02 - Consultar ocorrências

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Consultar ocorrências |
| **Descrição** | Obter os marcadores geográficos de ocorrências para o mapa. |
| **Atores** | Visitante e cidadão. |
| **Tipo** | Primário: consulta central de visualização de ocorrências. |
| **Referências** | HU02; `GET /occurrences`. |
| **Pré-condições** | API disponível. |
| **Fluxo principal** | 1. Ator solicita ocorrências. 2. Sistema consulta os registros. 3. Sistema seleciona id, latitude, longitude e status. 4. Sistema retorna a lista. |
| **Fluxos alternativos** | A1: sem ocorrências, retorna lista vazia com 200. |
| **Fluxos não típicos** | E1: falha de banco impede a consulta e é tratada como erro interno. |
| **Pós-condições** | Nenhum dado é alterado. |
| **Pontos de extensão** | UC03 pode ser acionado após seleção de marcador. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | HTTP JSON; resposta pública com id, latitude, longitude e status. |

## UC03 - Consultar detalhe da ocorrência

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Consultar detalhe da ocorrência |
| **Descrição** | Exibir dados básicos da ocorrência selecionada. |
| **Atores** | Visitante e cidadão. |
| **Tipo** | Primário: necessário para compreender o marcador consultado. |
| **Referências** | HU02; `GET /occurrences/:id`. |
| **Pré-condições** | A consulta informa um identificador. |
| **Fluxo principal** | 1. Ator informa id. 2. Sistema valida o intervalo. 3. Sistema busca ocorrência, categoria e região. 4. Sistema retorna descrição, localização, status e foto. |
| **Fluxos alternativos** | A1: ocorrência sem foto retorna `cover: null`. |
| **Fluxos não típicos** | E1: id inválido retorna 400. E2: id inexistente retorna 404. |
| **Pós-condições** | Nenhum dado é alterado. |
| **Pontos de extensão** | Pode originar UC11 e UC12 para moderador ou acompanhar a ocorrência em versão futura. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | HTTP JSON; id inteiro entre 1 e 2147483647. |

## UC04 - Pré-validar registro da ocorrência

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Pré-validar registro da ocorrência |
| **Descrição** | Confirmar categoria e cobertura territorial antes do cadastro. |
| **Atores** | Cidadão autenticado; Sistema de mapas. |
| **Tipo** | Primário: etapa obrigatória do registro. |
| **Referências** | HU01.2; `POST /occurrence-registration/preflight`. |
| **Pré-condições** | Token válido; coordenadas e categoria informadas. |
| **Fluxo principal** | 1. Cidadão envia coordenadas e categoria. 2. Sistema valida o DTO. 3. Executa UC06. 4. Executa UC05. 5. Retorna região, categoria e localização confirmadas. |
| **Fluxos alternativos** | A1: todas as informações são válidas e o sistema autoriza a continuidade do formulário. |
| **Fluxos não típicos** | E1: DTO inválido retorna 400. E2: categoria inexistente retorna 404. E3: categoria inativa retorna 400. E4: falha territorial retorna 422. |
| **Pós-condições** | Não persiste ocorrência; devolve identificadores confirmados. |
| **Pontos de extensão** | Pode anteceder UC07. |
| **Casos de uso incluídos** | UC05 Verificar região atendida; UC06 Selecionar categoria ativa. |
| **Outros requisitos (Interfaces)** | HTTP JSON protegido por JWT; latitude, longitude e `categoryId`. |

## UC05 - Verificar região atendida

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Verificar região atendida |
| **Descrição** | Determinar se coordenadas pertencem a uma região ativa. |
| **Atores** | Cidadão autenticado ou UC04; Sistema de mapas. |
| **Tipo** | Primário: bloqueia registros fora da cobertura. |
| **Referências** | HU01 e HU07; `POST /regions/check`. |
| **Pré-condições** | Coordenadas são informadas. |
| **Fluxo principal** | 1. Ator envia coordenadas. 2. Sistema consulta geocodificação reversa. 3. Normaliza bairro, município e estado. 4. Compara com regiões cadastradas. 5. Confirma região ativa. |
| **Fluxos alternativos** | A1: região encontrada, mas inativa, retorna `allowed: false`. |
| **Fluxos não típicos** | E1: coordenadas inválidas retornam 400. E2: ausência de endereço, bairro inconclusivo, região não atendida ou falha externa produzem motivo específico. |
| **Pós-condições** | Nenhuma alteração é persistida; retorna confirmação ou bloqueio. |
| **Pontos de extensão** | Nenhum. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | Integração com Nominatim; coordenadas WGS84. |

## UC06 - Selecionar categoria ativa

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Selecionar categoria ativa |
| **Descrição** | Oferecer e confirmar categorias permitidas para registro. |
| **Atores** | Cidadão autenticado ou UC04. |
| **Tipo** | Primário: parte obrigatória do formulário de ocorrência. |
| **Referências** | HU01 e HU06; `GET /categories/active`. |
| **Pré-condições** | Token válido quando iniciado por HTTP. |
| **Fluxo principal** | 1. Ator solicita categorias ativas. 2. Sistema consulta categorias e ordena por nome. 3. Ator escolhe uma opção. 4. UC04 confirma o id selecionado. |
| **Fluxos alternativos** | A1: nenhuma categoria ativa resulta em lista vazia. |
| **Fluxos não típicos** | E1: id inexistente retorna 404. E2: categoria inativa retorna 400. |
| **Pós-condições** | Categoria ativa fica selecionada em memória da interação. |
| **Pontos de extensão** | Pode ser estendido pela criação de categoria em administração. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | HTTP JSON protegido por JWT; id inteiro positivo. |

## UC07 - Preparar dados da ocorrência

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Preparar dados da ocorrência |
| **Descrição** | Normalizar e confirmar dados antes da persistência. |
| **Atores** | Fluxo consumidor interno. |
| **Tipo** | Primário: garante integridade dos dados do registro. |
| **Referências** | HU01.3; `OccurrenceRegistrationService.prepareOccurrence`. |
| **Pré-condições** | DTO contém título, descrição, categoria, coordenadas e imagem opcional válidos. |
| **Fluxo principal** | 1. Serviço recebe DTO. 2. Executa UC04 novamente. 3. Remove espaços dos textos. 4. Combina ids confirmados, coordenadas e imagem. 5. Retorna dados preparados. |
| **Fluxos alternativos** | A1: imagem ausente não inclui o campo no objeto retornado. |
| **Fluxos não típicos** | E1: DTO inválido ou pré-validação negada propaga o erro sem persistir. |
| **Pós-condições** | Dados confiáveis ficam prontos para o fluxo consumidor. |
| **Pontos de extensão** | O futuro endpoint de confirmação consome o resultado. |
| **Casos de uso incluídos** | UC04 Pré-validar registro da ocorrência. |
| **Outros requisitos (Interfaces)** | Interface interna TypeScript; imagem JPEG, PNG ou WebP de até 5 MiB. |

## UC08 - Criar monitoramento

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Criar monitoramento |
| **Descrição** | Registrar acompanhamento por região, categoria ou ambos. |
| **Atores** | Cidadão autenticado. |
| **Tipo** | Secundário: funcionalidade frequente, mas não bloqueia o cadastro principal. |
| **Referências** | HU04; `POST /monitorings`. |
| **Pré-condições** | Token válido. |
| **Fluxo principal** | 1. Cidadão envia critérios. 2. Sistema exige ao menos um. 3. Confirma entidades ativas. 4. Procura duplicidade. 5. Persiste monitoramento ativo. |
| **Fluxos alternativos** | A1: somente região ou somente categoria é aceita. A2: ambos podem ser usados em conjunto. |
| **Fluxos não típicos** | E1: sem critério retorna 400. E2: entidade inexistente retorna 404. E3: entidade inativa retorna 400. E4: duplicidade retorna 409. |
| **Pós-condições** | Monitoramento ativo pertence ao usuário. |
| **Pontos de extensão** | UC10 é executado após persistência de ocorrência compatível. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | HTTP JSON protegido por JWT; `regionId` e/ou `categoryId`. |

## UC09 - Consultar monitoramentos

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Consultar monitoramentos |
| **Descrição** | Listar monitoramentos próprios ou consultar um deles. |
| **Atores** | Cidadão autenticado. |
| **Tipo** | Secundário: apoia o gerenciamento de acompanhamento. |
| **Referências** | HU04; `GET /monitorings` e `GET /monitorings/:id`. |
| **Pré-condições** | Token válido. |
| **Fluxo principal** | 1. Cidadão solicita lista ou id. 2. Sistema identifica o usuário. 3. Busca monitoramentos ativos. 4. Retorna critérios de região e categoria. |
| **Fluxos alternativos** | A1: lista vazia retorna 200 quando o usuário não possui monitoramentos. |
| **Fluxos não típicos** | E1: id inexistente retorna 404. E2: recurso de outro usuário retorna 403. |
| **Pós-condições** | Nenhuma alteração é persistida. |
| **Pontos de extensão** | Nenhum. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | HTTP JSON protegido por JWT; ordenação do mais recente para o mais antigo. |

## UC10 - Notificar nova ocorrência

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Notificar nova ocorrência |
| **Descrição** | Notificar usuários cujos monitoramentos correspondem à ocorrência criada. |
| **Atores** | Fluxo consumidor após persistência; Serviço de email. |
| **Tipo** | Opcional: entrega complementar ao registro. |
| **Referências** | HU04.2; `MonitoringsService.notifyOnNewOccurrence`. |
| **Pré-condições** | A nova ocorrência já foi persistida. |
| **Fluxo principal** | 1. Fluxo informa ocorrência. 2. Sistema busca monitoramentos ativos. 3. Confere região e categoria. 4. Remove usuários duplicados. 5. Envia uma notificação por usuário. |
| **Fluxos alternativos** | A1: sem correspondências, encerra sem envio. |
| **Fluxos não típicos** | E1: consulta ou envio falha e o erro é propagado ao chamador. |
| **Pós-condições** | Emails são enviados aos destinatários compatíveis. |
| **Pontos de extensão** | Estende UC08 quando uma nova ocorrência é compatível. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | Chamada interna TypeScript; integração HTTP com serviço de email. |

## UC11 - Validar ocorrência

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Validar ocorrência |
| **Descrição** | Registrar análise moderadora sem alterar o status de atendimento. |
| **Atores** | Moderador. |
| **Tipo** | Secundário: operação administrativa, não comum ao cidadão. |
| **Referências** | HU10.1; `PATCH /occurrences/:id/validate`. |
| **Pré-condições** | Token de moderador e ocorrência não concluída. |
| **Fluxo principal** | 1. Moderador informa id. 2. Sistema autoriza. 3. Busca a ocorrência. 4. Define `validated: true`. 5. Retorna o registro. |
| **Fluxos alternativos** | A1: ocorrência já validada retorna idempotentemente o registro existente. |
| **Fluxos não típicos** | E1: não autenticado ou sem papel retorna 401/403. E2: id inexistente retorna 404. E3: ocorrência concluída retorna 409. E4: corpo ou id inválido retorna 400. |
| **Pós-condições** | `validated` é verdadeiro e status permanece `PENDING`. |
| **Pontos de extensão** | Habilita UC12 após validação. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | HTTP PATCH sem corpo; autorização JWT `MODERATOR`. |

## UC12 - Concluir ocorrência

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Concluir ocorrência |
| **Descrição** | Encerrar ocorrência pendente previamente validada. |
| **Atores** | Moderador; Serviço de email, opcional. |
| **Tipo** | Secundário: fechamento realizado por moderador. |
| **Referências** | HU10.3; `PATCH /occurrences/:id/conclude`. |
| **Pré-condições** | Ocorrência existe, está `PENDING` e validada. |
| **Fluxo principal** | 1. Moderador informa id. 2. Sistema autoriza. 3. Atualiza atomicamente o registro. 4. Preenche `concludedAt`. 5. Dispara UC15, se disponível. 6. Retorna a ocorrência. |
| **Fluxos alternativos** | A1: UC15 falha ou está ausente, mas a conclusão permanece válida. |
| **Fluxos não típicos** | E1: sem papel retorna 401/403. E2: inexistente retorna 404. E3: não validada ou já concluída retorna 409. E4: corpo ou id inválido retorna 400. |
| **Pós-condições** | Status é `CONCLUDED` e data de conclusão é armazenada. |
| **Pontos de extensão** | UC15 Notificar conclusão. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | HTTP PATCH sem corpo; notificação opcional e best-effort. |

## UC13 - Gerenciar categorias

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Gerenciar categorias |
| **Descrição** | Listar, criar ou renomear categorias de ocorrência. |
| **Atores** | Administrador; Visitante na listagem pública. |
| **Tipo** | Secundário: parametrização menos frequente que uso cotidiano. |
| **Referências** | HU06; `GET/POST /categories`, `PATCH /categories/:id`. |
| **Pré-condições** | Escrita exige papel ADMIN; listagem completa é pública. |
| **Fluxo principal** | 1. Administrador seleciona ação. 2. Sistema autoriza escrita. 3. Valida e normaliza o nome. 4. Cria ou altera categoria. 5. Retorna o registro afetado. |
| **Fluxos alternativos** | A1: listagem retorna todas as categorias, inclusive inativas. |
| **Fluxos não típicos** | E1: nome inválido ou campo adicional retorna 400. E2: falta de papel retorna 401/403. E3: id inexistente retorna 404. |
| **Pós-condições** | Categoria nova ou renomeada fica persistida. |
| **Pontos de extensão** | Nenhum. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | HTTP JSON; nome obrigatório, não vazio, até 100 caracteres. |

## UC14 - Gerenciar regiões

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Gerenciar regiões |
| **Descrição** | Pesquisar, ativar ou desativar regiões de atendimento. |
| **Atores** | Administrador; Sistema de mapas. |
| **Tipo** | Secundário: parametrização administrativa. |
| **Referências** | HU07; `GET /regions/search`, `POST /regions`, `PATCH /regions/:id`. |
| **Pré-condições** | Papel ADMIN; candidato de região possui contexto válido. |
| **Fluxo principal** | 1. Administrador escolhe ação. 2. Sistema valida autorização. 3. Pesquisa no provedor, ativa por `providerId` ou altera status. 4. Persiste configuração. 5. Retorna candidatos ou registro. |
| **Fluxos alternativos** | A1: ativar uma região existente a reativa sem duplicar. A2: desativar preserva ocorrências vinculadas. |
| **Fluxos não típicos** | E1: consulta curta retorna 400. E2: dados territoriais vazios retornam 400. E3: falta de papel retorna 401/403. E4: id inexistente retorna 404. |
| **Pós-condições** | Próximas verificações utilizam o status regional atualizado. |
| **Pontos de extensão** | Pode executar busca no Sistema de mapas. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | HTTP JSON e JWT ADMIN; integração com Nominatim. |

## UC15 - Notificar conclusão

| Item | Conteúdo |
| --- | --- |
| **Nome do caso de uso** | Notificar conclusão |
| **Descrição** | Informar o autor sobre a conclusão de sua ocorrência. |
| **Atores** | UC12; Serviço de email. |
| **Tipo** | Opcional: não altera o resultado da conclusão. |
| **Referências** | HU10.3; `OccurrenceNotifier.notifyCompletion`. |
| **Pré-condições** | Ocorrência concluída; existe notificador configurado. |
| **Fluxo principal** | 1. UC12 fornece autor e título. 2. Sistema localiza email do autor. 3. Solicita envio ao serviço externo. 4. Não aguarda garantia na transação de conclusão. |
| **Fluxos alternativos** | A1: sem notificador, UC12 encerra normalmente. |
| **Fluxos não típicos** | E1: falha no email é absorvida e não desfaz a conclusão. |
| **Pós-condições** | Tentativa de entrega realizada ou ignorada sem alterar a ocorrência. |
| **Pontos de extensão** | Estende UC12 após a persistência concluída. |
| **Casos de uso incluídos** | Nenhum. |
| **Outros requisitos (Interfaces)** | Interface interna opcional; email por provedor HTTP. |
