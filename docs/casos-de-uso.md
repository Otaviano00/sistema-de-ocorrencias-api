# Diagrama de caso de uso

O diagrama apresenta as capacidades expostas atualmente pela API e os atores
externos necessários. O cadastro definitivo de ocorrências foi omitido porque a
implementação atual oferece somente pré-validação e preparação interna dos dados.

```mermaid
flowchart LR
    visitor([Visitante])
    citizen([Cidadão autenticado])
    moderator([Moderador])
    admin([Administrador])
    maps([Provedor de mapas])
    email([Serviço de email])

    subgraph api[Sistema de ocorrências - API]
        login([Autenticar usuário])
        listOccurrences([Consultar ocorrências no mapa])
        occurrenceDetail([Consultar detalhe de ocorrência])
        listRegions([Consultar regiões])
        listCategories([Consultar categorias])
        activeCategories([Consultar categorias ativas])
        checkArea([Verificar atendimento territorial])
        preflight([Pré-validar cadastro de ocorrência])
        prepare([Preparar dados de ocorrência])
        createMonitoring([Criar monitoramento])
        listMonitorings([Listar monitoramentos])
        monitoringDetail([Consultar monitoramento próprio])
        validate([Validar ocorrência])
        conclude([Concluir ocorrência])
        searchRegion([Pesquisar região no provedor])
        activateRegion([Ativar região])
        updateRegion([Alterar status da região])
        createCategory([Criar categoria])
        updateCategory([Alterar categoria])
        notifyNew([Notificar nova ocorrência monitorada])
        notifyCompletion([Notificar conclusão])
    end

    visitor --> login
    visitor --> listOccurrences
    visitor --> occurrenceDetail
    visitor --> listRegions
    visitor --> listCategories

    citizen --> activeCategories
    citizen --> checkArea
    citizen --> preflight
    citizen --> prepare
    citizen --> createMonitoring
    citizen --> listMonitorings
    citizen --> monitoringDetail

    moderator --> validate
    moderator --> conclude

    admin --> searchRegion
    admin --> activateRegion
    admin --> updateRegion
    admin --> createCategory
    admin --> updateCategory

    checkArea --> maps
    preflight --> maps
    searchRegion --> maps
    notifyNew --> email
    notifyCompletion --> email

    preflight -. inclui .-> activeCategories
    preflight -. inclui .-> checkArea
    prepare -. inclui .-> preflight
    conclude -. estende .-> notifyCompletion

    moderator -. papel protegido .-> citizen
    admin -. papel protegido .-> citizen
```

## Observações

- `Autenticar usuário` emite o token JWT usado nas operações protegidas.
- Monitoramentos são criados a partir de região, categoria ou ambos.
- A consulta de ocorrências e seu detalhe é pública.
- Validação e conclusão exigem papel `MODERATOR`.
- Administração de categorias e regiões exige papel `ADMIN`.
- O provedor de mapas é um sistema externo; o serviço de email também é externo.
