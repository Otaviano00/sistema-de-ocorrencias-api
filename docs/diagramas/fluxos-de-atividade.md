# Diagramas de fluxo de atividade

## Autenticação

```mermaid
flowchart TD
    A([Receber POST /auth/login]) --> B[Validar formato de email e senha]
    B --> C{Formato válido?}
    C -- não --> D[Retornar HTTP 400]
    C -- sim --> E[Buscar usuário por email]
    E --> F{Usuário existe?}
    F -- não --> G[Retornar HTTP 401]
    F -- sim --> H[Comparar senha com hash]
    H --> I{Senha confere?}
    I -- não --> G
    I -- sim --> J[Emitir token JWT com identidade e papel]
    J --> K([Retornar token])
```

## Verificação territorial no pré-cadastro

```mermaid
flowchart TD
    A([Receber pré-validação]) --> B[Autorizar usuário]
    B --> C{Categoria ativa?}
    C -- não --> D[Retornar erro 404 ou 400]
    C -- sim --> E[Consultar coordenadas no MapasService]
    E --> F{Provedor tem resultado utilizável?}
    F -- não --> G[Montar motivo de bloqueio]
    G --> H[Retornar HTTP 422]
    F -- sim --> I[Resolver bairro, município e estado]
    I --> J{Há região ativa correspondente?}
    J -- não --> H
    J -- sim --> K[Retornar região e localização confirmadas]
```

## Consulta de ocorrências no mapa

```mermaid
flowchart TD
    A([Receber GET /occurrences]) --> B[Consultar ocorrências no Prisma]
    B --> C[Selecionar id, latitude, longitude e status]
    C --> D{Há ocorrências?}
    D -- sim --> E[Retornar lista de marcadores]
    D -- não --> F[Retornar lista vazia]
    E --> G([Fim])
    F --> G
```

## Criação de monitoramento

```mermaid
flowchart TD
    A([Receber monitoramento]) --> B[Identificar usuário pelo JWT]
    B --> C[Validar região e categoria informadas]
    C --> D{Ao menos um filtro e todos ativos?}
    D -- não --> E[Retornar 400 ou 404]
    D -- sim --> F[Buscar combinação ativa duplicada]
    F --> G{Duplicado?}
    G -- sim --> H[Retornar HTTP 409]
    G -- não --> I[Persistir FollowUp ativo]
    I --> J([Retornar monitoramento])
```

## Notificação de nova ocorrência

```mermaid
flowchart TD
    A([Nova ocorrência persistida]) --> B[Chamar notifyOnNewOccurrence]
    B --> C[Buscar monitoramentos ativos por critérios]
    C --> D[Filtrar correspondência de região]
    D --> E[Filtrar correspondência de categoria]
    E --> F[Deduplicar usuários]
    F --> G{Há destinatários?}
    G -- não --> H([Encerrar sem enviar])
    G -- sim --> I[Enviar notificações em paralelo]
    I --> J{Todos os envios concluíram?}
    J -- sim --> K([Encerrar])
    J -- não --> L[Propagar falha ao chamador]
```

A entrada deste fluxo é um serviço interno. O endpoint público de criação de
ocorrência, que chamará o serviço após persistência, ainda não existe.

## Validação e conclusão de ocorrência

```mermaid
flowchart TD
    A([Moderador envia solicitação]) --> B{Operação solicitada?}
    B -- validar --> C[Buscar ocorrência]
    C --> D{Existe e não está concluída?}
    D -- não --> E[Retornar 404 ou 409]
    D -- sim --> F{Já está validada?}
    F -- sim --> G[Retornar registro sem atualizar]
    F -- não --> H[Definir validated = true]
    H --> I[Retornar ocorrência]
    B -- concluir --> J[Atualizar condição atômica: PENDING e validada]
    J --> K{Contagem atualizada?}
    K -- não --> L[Buscar estado e retornar 404 ou 409]
    K -- sim --> M[Definir CONCLUDED e concludedAt]
    M --> N[Disparar notificação opcional sem aguardar garantia]
    N --> O[Retornar ocorrência concluída]
```

## Administração territorial

```mermaid
flowchart TD
    A([Administrador inicia operação]) --> B{Operação?}
    B -- pesquisar --> C[Consultar Nominatim]
    C --> D[Filtrar bairros reconhecidos]
    D --> E[Retornar candidatos com contexto]
    B -- ativar --> F[Validar providerId e dados territoriais]
    F --> G[Persistir ou reutilizar região]
    G --> H[Marcar região como ativa]
    B -- desativar --> I[Buscar região pelo id]
    I --> J[Marcar isActive = false]
    J --> K[Preservar ocorrências existentes]
    E --> L([Fim])
    H --> L
    K --> L
```
