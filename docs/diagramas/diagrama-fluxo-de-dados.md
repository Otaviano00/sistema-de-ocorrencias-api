# Diagramas de fluxo de dados (DFD)

Os diagramas seguem as convenções apresentadas em `Context DFD.pdf`:

- entidades externas em retângulos;
- processos em círculos, nomeados com verbo e substantivo;
- depósitos representados como formato aberto;
- fluxos direcionados e rotulados com substantivo qualificado.

O sistema é a API NestJS. As entidades externas correspondem aos atores ou
serviços com os quais a API troca informações.

## Diagrama de contexto

```mermaid
flowchart LR
    Visitante[Visitante]
    Cidadao[Cidadão]
    Moderador[Moderador]
    Administrador[Administrador]
    Mapas[Sistema de mapas]
    Email[Serviço de email]
    Sistema((Sistema de ocorrências))

    Visitante -- "Credenciais de acesso" --> Sistema
    Sistema -- "Token de acesso" --> Visitante
    Visitante -- "Consulta pública" --> Sistema
    Sistema -- "Marcadores de ocorrências" --> Visitante

    Cidadao -- "Coordenadas e categoria selecionada" --> Sistema
    Cidadao -- "Critérios de monitoramento" --> Sistema
    Sistema -- "Região confirmada" --> Cidadao
    Sistema -- "Ocorrências monitoradas" --> Cidadao

    Moderador -- "Validação de ocorrência" --> Sistema
    Moderador -- "Conclusão de ocorrência" --> Sistema
    Sistema -- "Ocorrência atualizada" --> Moderador

    Administrador -- "Categoria configurada" --> Sistema
    Administrador -- "Região configurada" --> Sistema
    Sistema -- "Parâmetros administrativos" --> Administrador

    Sistema -- "Coordenadas para localização" --> Mapas
    Mapas -- "Endereço geográfico" --> Sistema
    Sistema -- "Busca regional" --> Mapas
    Mapas -- "Regiões reconhecidas" --> Sistema

    Sistema -- "Notificação de ocorrência" --> Email
    Email -- "Confirmação de entrega" --> Sistema

    classDef external fill:#eef4ff,stroke:#4a78c2,stroke-width:3px,color:#315f9b
    classDef process fill:#fff5f5,stroke:#c43b3b,stroke-width:3px,color:#9f2424
    class Visitante,Cidadao,Moderador,Administrador,Mapas,Email external
    class Sistema process
```

## DFD de nível 1

```mermaid
flowchart LR
    Visitante[Visitante]
    Cidadao[Cidadão]
    Moderador[Moderador]
    Administrador[Administrador]
    Mapas[Sistema de mapas]
    Email[Serviço de email]

    P1((1.0 Autenticar usuário))
    P2((2.0 Consultar ocorrências))
    P3((3.0 Validar cadastro territorial))
    P4((4.0 Preparar ocorrência))
    P5((5.0 Gerenciar monitoramentos))
    P6((6.0 Moderar ocorrências))
    P7((7.0 Gerenciar parâmetros))
    P8((8.0 Enviar notificações))

    D1[/D1 Usuários/]
    D2[/D2 Ocorrências/]
    D3[/D3 Categorias/]
    D4[/D4 Regiões/]
    D5[/D5 Acompanhamentos/]

    Visitante -- "Credenciais de acesso" --> P1
    P1 -- "Usuário encontrado" --> D1
    D1 -- "Usuário encontrado" --> P1
    P1 -- "Token de acesso" --> Visitante

    Visitante -- "Consulta de mapa" --> P2
    Cidadao -- "Consulta de mapa" --> P2
    P2 -- "Identificador consultado" --> D2
    D2 -- "Ocorrência cadastrada" --> P2
    P2 -- "Marcadores de ocorrências" --> Visitante
    P2 -- "Detalhes da ocorrência" --> Cidadao
    P2 -- "Categoria consultada" --> D3
    D3 -- "Categoria consultada" --> P2
    P2 -- "Região consultada" --> D4
    D4 -- "Região consultada" --> P2

    Cidadao -- "Coordenadas selecionadas" --> P3
    P3 -- "Coordenadas geográficas" --> Mapas
    Mapas -- "Endereço geográfico" --> P3
    P3 -- "Categoria selecionada" --> D3
    D3 -- "Categoria selecionada" --> P3
    P3 -- "Região encontrada" --> D4
    D4 -- "Região encontrada" --> P3
    P3 -- "Região confirmada" --> Cidadao

    P3 -- "Validação territorial confirmada" --> P4
    Cidadao -- "Título e descrição informados" --> P4
    P4 -- "Ocorrência preparada" --> Cidadao

    Cidadao -- "Critérios de monitoramento" --> P5
    P5 -- "Monitoramento ativo" --> D5
    D5 -- "Monitoramento ativo" --> P5
    P5 -- "Monitoramento confirmado" --> Cidadao

    Moderador -- "Validação solicitada" --> P6
    Moderador -- "Conclusão solicitada" --> P6
    P6 -- "Ocorrência atualizada" --> D2
    D2 -- "Ocorrência atualizada" --> P6
    P6 -- "Estado de moderação" --> Moderador
    P6 -- "Conclusão registrada" --> P8

    Administrador -- "Categoria configurada" --> P7
    Administrador -- "Região configurada" --> P7
    P7 -- "Categoria atualizada" --> D3
    D3 -- "Categoria cadastrada" --> P7
    P7 -- "Região atualizada" --> D4
    D4 -- "Região cadastrada" --> P7
    P7 -- "Parâmetros regionais" --> Administrador

    P8 -- "Ocorrência correspondida" --> D5
    D5 -- "Usuários monitorando" --> P8
    P8 -- "Autor da ocorrência" --> D1
    D1 -- "Email do usuário" --> P8
    P8 -- "Notificação de ocorrência" --> Email
    Email -- "Confirmação de entrega" --> P8

    classDef external fill:#eef4ff,stroke:#4a78c2,stroke-width:3px,color:#315f9b
    classDef process fill:#fff5f5,stroke:#c43b3b,stroke-width:3px,color:#9f2424
    classDef store fill:#f1fff3,stroke:#2f8f4e,stroke-width:2px,color:#246b3a
    class Visitante,Cidadao,Moderador,Administrador,Mapas,Email external
    class P1,P2,P3,P4,P5,P6,P7,P8 process
    class D1,D2,D3,D4,D5 store
```

## Regras aplicadas

1. Entidades externas são inteligentes e não se conectam diretamente entre si.
2. Processos e depósitos são nomeados sem usar as palavras “dados” ou “processo”.
3. Processos começam com verbo e identificam a transformação executada.
4. Fluxos recebem rótulos de substantivos qualificados.
5. Nenhum depósito se conecta diretamente a outro depósito.
6. Uma ocorrência preparada não é representada como persistida; a confirmação de
   registro continua atribuída ao fluxo de consumo que ainda não possui endpoint
   público nesta branch.
7. A linha de notificação de conclusão é best-effort e não altera a conclusão
   persistida quando o envio falha.
