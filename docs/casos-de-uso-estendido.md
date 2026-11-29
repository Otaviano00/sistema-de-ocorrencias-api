# Casos de uso estendidos

Os casos de uso abaixo descrevem o comportamento observável da API em formato
tabular. A numeração dos fluxos permite identificar onde ocorre cada alternativa
ou exceção.

## UC01 - Autenticar usuário

| Campo | Descrição |
| --- | --- |
| **Identificador** | UC01 |
| **Nome** | Autenticar usuário |
| **Ator principal** | Visitante |
| **Objetivo** | Obter um token de acesso para utilizar operações protegidas. |
| **Pré-condições** | Existe uma conta cadastrada e a API está disponível. |
| **Pós-condições de sucesso** | A API emite um token JWT com a identidade e o papel do usuário. |
| **Gatilho** | `POST /auth/login` com email e senha. |
| **Relacionamentos** | Nenhum. |

### Fluxo principal

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Informa email e senha. | Recebe o DTO de autenticação. |
| 2 | - | Valida o formato dos campos. |
| 3 | - | Localiza o usuário por email. |
| 4 | - | Compara a senha informada com o hash armazenado. |
| 5 | - | Emite o token JWT e retorna o resultado da autenticação. |

### Fluxos alternativos e exceções

| Referência | Condição | Resultado |
| --- | --- | --- |
| A1 - passo 2 | Dados possuem formato inválido. | Retorna HTTP 400. |
| E1 - passo 3 | Usuário não localizado. | Retorna HTTP 401 sem informar qual campo falhou. |
| E2 - passo 4 | Senha não confere. | Retorna HTTP 401. |

## UC04 - Pré-validar registro da ocorrência

| Campo | Descrição |
| --- | --- |
| **Identificador** | UC04 |
| **Nome** | Pré-validar registro da ocorrência |
| **Ator principal** | Cidadão autenticado |
| **Atores secundários** | Sistema de mapas |
| **Objetivo** | Confirmar categoria ativa e região atendida antes do cadastro. |
| **Pré-condições** | O usuário possui token JWT válido. |
| **Pós-condições de sucesso** | Região, categoria e contexto geográfico confirmados são retornados. |
| **Pós-condições de falha** | Nenhuma ocorrência é persistida. |
| **Gatilho** | `POST /occurrence-registration/preflight`. |
| **Relacionamentos** | Inclui UC05 e UC06. |

### Fluxo principal

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Envia latitude, longitude e `categoryId`. | Recebe os dados e valida o token. |
| 2 | - | Valida o DTO e rejeita campos adicionais. |
| 3 | - | Localiza a categoria pelo identificador. |
| 4 | - | Verifica que a categoria está ativa. |
| 5 | - | Executa UC05 para verificar a região atendida. |
| 6 | - | Retorna categoria, região e localização confirmadas. |

### Fluxos alternativos e exceções

| Referência | Condição | Resultado |
| --- | --- | --- |
| A1 - passo 2 | Latitude, longitude ou identificador fora do formato aceito. | Retorna HTTP 400. |
| E1 - passo 3 | Categoria inexistente. | Retorna HTTP 404. |
| E2 - passo 4 | Categoria inativa. | Retorna HTTP 400. |
| E3 - passo 5 | Endereço não encontrado, bairro inconclusivo, região não atendida ou falha externa. | Retorna HTTP 422 com `reason`, `message` e contexto disponível. |

## UC08 - Criar monitoramento

| Campo | Descrição |
| --- | --- |
| **Identificador** | UC08 |
| **Nome** | Criar monitoramento |
| **Ator principal** | Cidadão autenticado |
| **Objetivo** | Acompanhar futuras ocorrências por região, categoria ou ambos. |
| **Pré-condições** | O usuário possui token JWT válido. |
| **Pós-condições de sucesso** | Existe um monitoramento ativo associado ao usuário. |
| **Gatilho** | `POST /monitorings`. |
| **Relacionamentos** | Pode ser estendido por UC10 após a persistência de uma nova ocorrência. |

### Fluxo principal

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Envia `regionId`, `categoryId` ou ambos. | Identifica o usuário pelo token. |
| 2 | - | Verifica que ao menos um critério foi informado. |
| 3 | - | Confirma que a região informada existe e está ativa. |
| 4 | - | Confirma que a categoria informada existe e está ativa. |
| 5 | - | Procura combinação equivalente já ativa para o usuário. |
| 6 | - | Persiste o novo monitoramento ativo. |

### Fluxos alternativos e exceções

| Referência | Condição | Resultado |
| --- | --- | --- |
| A1 - passo 2 | Nenhum critério foi informado. | Retorna HTTP 400. |
| E1 - passos 3 e 4 | Região ou categoria não existe. | Retorna HTTP 404. |
| E2 - passos 3 e 4 | Região ou categoria está inativa. | Retorna HTTP 400. |
| E3 - passo 5 | Já existe a mesma combinação ativa. | Retorna HTTP 409. |

## UC12 - Concluir ocorrência

| Campo | Descrição |
| --- | --- |
| **Identificador** | UC12 |
| **Nome** | Concluir ocorrência |
| **Ator principal** | Moderador autenticado |
| **Atores secundários** | Serviço de email, quando o notificador está configurado |
| **Objetivo** | Marcar como concluída uma ocorrência validada. |
| **Pré-condições** | A ocorrência existe, está `PENDING` e possui `validated: true`. |
| **Pós-condições de sucesso** | O status passa para `CONCLUDED` e `concludedAt` recebe a data da transição. |
| **Gatilho** | `PATCH /occurrences/:id/conclude` sem corpo. |
| **Relacionamentos** | Pode ser estendido por UC15. |

### Fluxo principal

| Passo | Ação do ator | Resposta do sistema |
| ---: | --- | --- |
| 1 | Informa o identificador da ocorrência. | Valida token e papel `MODERATOR`. |
| 2 | - | Valida o identificador e confirma que o corpo está vazio. |
| 3 | - | Atualiza atomicamente somente registros `PENDING` e validados. |
| 4 | - | Carrega a ocorrência concluída. |
| 5 | - | Dispara UC15 em modo best-effort, se configurado. |
| 6 | - | Retorna a ocorrência completa. |

### Fluxos alternativos e exceções

| Referência | Condição | Resultado |
| --- | --- | --- |
| E1 - passo 1 | Token ausente, inválido ou sem papel de moderador. | Retorna HTTP 401 ou 403. |
| A1 - passo 2 | Identificador ou corpo inválido. | Retorna HTTP 400. |
| E2 - passo 3 | Ocorrência inexistente. | Retorna HTTP 404. |
| E3 - passo 3 | Ocorrência já concluída ou não validada. | Retorna HTTP 409. |
| A2 - passo 5 | Notificador ausente ou falho. | A conclusão permanece persistida e é retornada. |
