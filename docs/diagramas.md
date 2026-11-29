# Diagramas da API

Esta documentação representa o comportamento da API NestJS a partir do código em
`src/`, do modelo Prisma e dos contratos registrados em `contratos-api.md`.

## Índice

- [Diagrama de caso de uso](casos-de-uso.md)
- [Caso de uso estendido](casos-de-uso-estendido.md)
- [Diagramas de classe](diagramas-de-classe.md)
- [Diagramas de fluxo de atividade](fluxos-de-atividade.md)

## Escopo e convenções

- Os diagramas usam Mermaid em blocos de código Markdown.
- As funcionalidades documentadas são rotas ou serviços presentes no código.
- O registro definitivo de ocorrência ainda não possui endpoint público; sua
  preparação está representada como capacidade interna, não como operação
  concluída pela API.
- O envio de notificações de nova ocorrência é um serviço interno que depende do
  fluxo futuro de persistência. A notificação de conclusão é opcional e não faz
  parte da garantia de transação do encerramento.
- Os papéis do sistema são `CITIZEN`, `MODERATOR` e `ADMIN`. Um usuário pode
  acumular permissões através do papel atribuído à conta.
