# Diagrama de casos de uso

```mermaid
usecase-beta
direction LR
accTitle: Casos de uso da API de ocorrências
accDescr {
  Atores interagem com a API para consultar ocorrências,
  realizar monitoramentos e administrar registros.
}

actor Visitante("Visitante")
actor Cidadao("Cidadão")
actor Moderador("Moderador")
actor Administrador("Administrador")
actor Mapas("Sistema de mapas")
actor Email("Serviço de email")

systemBoundary Sistema("Sistema de registro e acompanhamento de ocorrências")
  UC01("Autenticar usuário") <<Primário>>
  UC02("Consultar ocorrências") <<Primário>>
  UC03("Consultar detalhe da ocorrência") <<Primário>>
  UC04("Pré-validar registro da ocorrência") <<Primário>>
  UC05("Verificar região atendida") <<Primário>>
  UC06("Selecionar categoria ativa") <<Primário>>
  UC07("Preparar dados da ocorrência") <<Primário>>
  UC08("Criar monitoramento") <<Secundário>>
  UC09("Consultar monitoramentos") <<Secundário>>
  UC10("Notificar nova ocorrência") <<Opcional>>
  UC11("Validar ocorrência") <<Secundário>>
  UC12("Concluir ocorrência") <<Secundário>>
  UC13("Gerenciar categorias") <<Secundário>>
  UC14("Gerenciar regiões") <<Secundário>>
  UC15("Notificar conclusão") <<Opcional>>
end

Moderador --|> Cidadao
Administrador --|> Cidadao

Visitante --> UC01
Visitante --> UC02
Visitante --> UC03

Cidadao --> UC02
Cidadao --> UC03
Cidadao --> UC04
Cidadao --> UC07
Cidadao --> UC08
Cidadao --> UC09

Moderador --> UC11
Moderador --> UC12
Administrador --> UC13
Administrador --> UC14

Mapas --> UC05
Mapas --> UC14
Email --> UC10
Email --> UC15

UC04 ..> : include UC05
UC04 ..> : include UC06
UC07 ..> : include UC04
UC10 ..> : extend UC08
UC15 ..> : extend UC12
```

## Leitura das relações

- `Pré-validar registro da ocorrência` inclui a verificação da região atendida e a
  seleção de uma categoria ativa.
- `Preparar dados da ocorrência` inclui a pré-validação. É um serviço interno;
  a API ainda não publica o cadastro definitivo.
- A notificação de conclusão estende a conclusão somente quando existe um
  notificador configurado.
- A notificação de novas ocorrências estende o monitoramento quando uma nova
  ocorrência é persistida por um fluxo consumidor.

## Atores

| Ator | Permissões representadas |
| --- | --- |
| Visitante | Login e consultas públicas |
| Cidadão | Operações autenticadas de consulta e monitoramento |
| Moderador | Capacidades do cidadão, validação e conclusão |
| Administrador | Capacidades do cidadão e parametrização de categorias e regiões |
| Sistema de mapas | Geocodificação reversa e busca de regiões |
| Serviço de email | Entrega de notificações |
