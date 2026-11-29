# Casos de uso estendidos

## UC01 - Pré-validar registro de ocorrência

```mermaid
flowchart TD
    A([Início]) --> B{Token JWT válido?}
    B -- não --> B1[HTTP 401]
    B -- sim --> C[Receber latitude, longitude e categoryId]
    C --> D{DTO válido?}
    D -- não --> D1[HTTP 400: coordenadas ou identificador inválidos]
    D -- sim --> E[Buscar categoria pelo identificador]
    E --> F{Categoria existe?}
    F -- não --> F1[HTTP 404]
    F -- sim --> G{Categoria está ativa?}
    G -- não --> G1[HTTP 400]
    G -- sim --> H[Consultar geocodificação reversa]
    H --> I{Região é confirmadamente atendida?}
    I -- não --> I1[HTTP 422 com motivo territorial]
    I -- sim --> J[Retornar região, categoria e localização confirmadas]
    J --> K([Fim])
```

### Especificação

| Campo | Conteúdo |
| --- | --- |
| Ator principal | Usuário autenticado |
| Objetivo | Confirmar categoria ativa e cobertura territorial antes do cadastro |
| Pré-condições | Token JWT válido |
| Entrada | `latitude`, `longitude`, `categoryId` |
| Pós-condição de sucesso | Dados confiáveis de região, categoria e localização |
| Gatilho HTTP | `POST /occurrence-registration/preflight` |

### Fluxos alternativos

- **A1 - Categoria inexistente:** retorna `404` antes de consultar o provedor de mapas.
- **A2 - Categoria inativa:** retorna `400` antes de consultar o provedor.
- **A3 - Coordenada sem resultado:** retorna `422` com o motivo territorial.
- **A4 - Bairro inconclusivo ou região não atendida:** retorna `422`.
- **A5 - Provedor indisponível:** retorna `422` quando a cobertura não pode ser confirmada.

## UC02 - Concluir ocorrência

```mermaid
flowchart TD
    A([Início]) --> B{Token de moderador?}
    B -- não --> B1[HTTP 401 ou 403]
    B -- sim --> C{ID é válido?}
    C -- não --> C1[HTTP 400]
    C -- sim --> D[Atualizar ocorrências pendentes e validadas]
    D --> E{Uma ocorrência foi atualizada?}
    E -- sim --> F[Definir status CONCLUDED e concludedAt]
    E -- não --> G{Ocorrência existe?}
    G -- não --> G1[HTTP 404]
    G -- sim --> H[HTTP 409: já concluída ou ainda não validada]
    F --> I{Notificador configurado?}
    I -- sim --> J[Notificar em best-effort]
    I -- não --> K[Seguir sem notificação]
    J --> L[Retornar ocorrência concluída]
    K --> L
    L --> M([Fim])
```

### Especificação

| Campo | Conteúdo |
| --- | --- |
| Ator principal | Moderador autenticado |
| Objetivo | Encerrar uma ocorrência previamente validada |
| Pré-condições | A ocorrência existe, está `PENDING` e `validated: true` |
| Pós-condição de sucesso | Status `CONCLUDED`, data de conclusão preenchida |
| Gatilho HTTP | `PATCH /occurrences/:id/conclude` sem corpo |
| Regra transacional | A notificação não pode desfazer a conclusão persistida |

### Fluxos alternativos

- **A1 - Não encontrada:** retorna `404`.
- **A2 - Já concluída ou não validada:** retorna `409`.
- **A3 - Campos no corpo:** retorna `400`.
- **A4 - Notificação falha:** o erro é ignorado e a conclusão permanece válida.

## UC03 - Criar monitoramento

```mermaid
flowchart TD
    A([Início]) --> B{Usuário autenticado?}
    B -- não --> B1[HTTP 401]
    B -- sim --> C[Receber regionId e/ou categoryId]
    C --> D{Ao menos um critério informado?}
    D -- não --> D1[HTTP 400]
    D -- sim --> E{Região informada existe e está ativa?}
    E -- não --> E1[HTTP 400 ou 404]
    E -- sim --> F{Categoria informada existe e está ativa?}
    F -- não --> F1[HTTP 400 ou 404]
    F -- sim --> G{Combinação já está ativa para o usuário?}
    G -- sim --> G1[HTTP 409]
    G -- não --> H[Persistir monitoramento ativo]
    H --> I([Retornar monitoramento])
```

### Especificação

| Campo | Conteúdo |
| --- | --- |
| Ator principal | Usuário autenticado |
| Objetivo | Acompanhar futuras ocorrências por região e/ou categoria |
| Pré-condições | Critérios existentes e ativos |
| Pós-condição de sucesso | Monitoramento ativo associado ao usuário |
| Gatilho HTTP | `POST /monitorings` |

Quando uma ocorrência é persistida por um fluxo consumidor, o serviço interno pode
buscar monitoramentos correspondentes, deduplicar usuários e enviar uma
notificação por email para cada destinatário.
