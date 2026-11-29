# Diagrama de casos de uso

O diagrama usa a sintaxe nativa de casos de uso do Mermaid (`usecase-beta`). A
fronteira identifica o sistema, os atores são declarados explicitamente e os casos
de uso aparecem como elipses.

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
  UC01("Autenticar usuário")
  UC02("Consultar ocorrências")
  UC03("Consultar detalhe da ocorrência")
  UC04("Pré-validar registro da ocorrência")
  UC05("Verificar região atendida")
  UC06("Selecionar categoria ativa")
  UC07("Preparar dados da ocorrência")
  UC08("Criar monitoramento")
  UC09("Consultar monitoramentos")
  UC10("Notificar nova ocorrência")
  UC11("Validar ocorrência")
  UC12("Concluir ocorrência")
  UC13("Gerenciar categorias")
  UC14("Gerenciar regiões")
  UC15("Notificar conclusão")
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
