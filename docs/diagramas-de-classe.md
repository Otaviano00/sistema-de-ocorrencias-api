# Diagrama de classes

O diagrama utiliza os elementos do modelo de classes UML apresentados em
`UML-class_diagram.ppt`: cada classe possui nome, atributos e operações; as
associações informam multiplicidade nas duas extremidades.

## Modelo conceitual do domínio

```mermaid
classDiagram
    direction LR

    class Usuario {
        -id: int
        -nome: string
        -email: string
        -hashSenha: string
        -papel: UserRole
        +autenticar(senha: string) boolean
        +podeModeradar() boolean
        +podeAdministrar() boolean
    }

    class PapelUsuario {
        <<enumeration>>
        CITIZEN
        MODERATOR
        ADMIN
    }

    class Categoria {
        -id: int
        -nome: string
        -ativa: boolean
        +ativar() void
        +renomear(nome: string) void
        +estaAtiva() boolean
    }

    class Regiao {
        -id: int
        -providerId: string
        -nome: string
        -municipio: string
        -estado: string
        -ativa: boolean
        +ativar() void
        +desativar() void
        +correspondeAoBairro(nome: string) boolean
    }

    class Ocorrencia {
        -id: int
        -titulo: string
        -descricao: string
        -foto: string
        -latitude: double
        -longitude: double
        -validada: boolean
        -status: StatusOcorrencia
        -criadaEm: DateTime
        -concluidaEm: DateTime
        +validar() void
        +concluir(instante: DateTime) void
        +podeSerConcluida() boolean
    }

    class StatusOcorrencia {
        <<enumeration>>
        PENDING
        CONCLUDED
    }

    class Acompanhamento {
        -id: int
        -usuarioId: int
        -regiaoId: int
        -categoriaId: int
        -ocorrenciaId: int
        -ativo: boolean
        -criadoEm: DateTime
        +corresponde(ocorrencia: Ocorrencia) boolean
        +desativar() void
    }

    class Notificacao {
        -assunto: string
        -mensagem: string
        +enviar() void
    }

    Usuario "1" -- "0..*" Ocorrencia : registra
    Categoria "1" -- "0..*" Ocorrencia : classifica
    Regiao "1" -- "0..*" Ocorrencia : localiza
    Usuario "1" -- "0..*" Acompanhamento : configura
    Acompanhamento "0..*" -- "0..1" Ocorrencia : acompanha
    Acompanhamento "0..*" -- "0..1" Categoria : filtra por
    Acompanhamento "0..*" -- "0..1" Regiao : filtra por
    Usuario "1" -- "0..*" Notificacao : recebe
    Notificacao ..> Ocorrencia : descreve
    Usuario --> PapelUsuario
    Ocorrencia --> StatusOcorrencia
```

## Classes de serviço da API

```mermaid
classDiagram
    direction LR

    class OccurrenceRegistrationService {
        -regions: RegionsService
        -categories: CategoriesService
        +preflight(dto: PreflightOccurrenceRegistrationDto)
        +validateForRegistration(dto: PreflightOccurrenceRegistrationDto)
        +prepareOccurrence(dto: CreateOccurrenceDto) PreparedOccurrence
    }

    class CategoriesService {
        -prisma: PrismaService
        +findAll()
        +findAllActive()
        +findActiveById(id: int)
        +create(dto: CategoryNameDto)
        +update(id: int, dto: CategoryNameDto)
    }

    class RegionsService {
        -prisma: PrismaService
        -maps: MapasService
        +findAll()
        +search(query: string)
        +verifyCoordinates(coordinates: Coordinates)
        +activate(dto: ActivateRegionDto)
        +activateExisting(id: int)
        +deactivate(id: int)
        -updateStatus(id: int, isActive: boolean)
    }

    class OccurrencesService {
        -prisma: PrismaService
        -notifier: OccurrenceNotifier
        +findAll()
        +findById(id: int)
        +validate(id: int)
        +conclude(id: int)
    }

    class MonitoringsService {
        -prisma: PrismaService
        -notificationService: NotificationService
        +create(userId: int, dto: CreateMonitoringDto)
        +notifyOnNewOccurrence(occurrence: NewOccurrence)
        +findAllByUser(userId: int)
        +findOneByUser(userId: int, id: int)
    }

    class MapasService {
        -cache: Map
        -provider: MapProvider
        +searchRegions(query: string) Promise
        +reverseGeocode(coordinates: Coordinates) Promise
    }

    class MapProvider {
        <<abstract>>
        +searchRegions(query: string) Promise
        +reverseGeocode(coordinates: Coordinates) Promise
    }

    class NominatimProvider {
        +searchRegions(query: string) Promise
        +reverseGeocode(coordinates: Coordinates) Promise
    }

    class NotificationService {
        -prisma: PrismaService
        -emailService: EmailService
        +sendNotification(userId: int, subject: string, message: string)
    }

    class EmailService {
        +sendEmail(to: string, subject: string, message: string)
    }

    class PrismaService {
        +occurrence
        +region
        +category
        +followUp
        +user
    }

    class OccurrenceNotifier {
        <<interface>>
        +notifyCompletion(userId: int, title: string) Promise
    }

    OccurrenceRegistrationService --> RegionsService
    OccurrenceRegistrationService --> CategoriesService
    RegionsService --> PrismaService
    RegionsService --> MapasService
    CategoriesService --> PrismaService
    OccurrencesService --> PrismaService
    OccurrencesService ..> OccurrenceNotifier : opcional
    MonitoringsService --> PrismaService
    MonitoringsService --> NotificationService
    MapasService o-- MapProvider
    NominatimProvider --|> MapProvider
    NotificationService --> PrismaService
    NotificationService --> EmailService
```

## Correspondência com o banco de dados

`Usuario`, `Categoria`, `Regiao`, `Ocorrencia` e `Acompanhamento` representam as
entidades Prisma `User`, `Category`, `Region`, `Occurrence` e `FollowUp`.
`Acompanhamento` também representa assinatura por ocorrência, porque o modelo
`FollowUp` aceita `occurrenceId` ou critérios de região e categoria.

As operações `autenticar`, `ativar`, `validar` e `concluir` são responsabilidades
de domínio representadas pelos serviços da API. O Prisma concentra a persistência;
por isso, entidades e serviços aparecem separados para não tratar tabelas como se
fossem a mesma coisa que os objetos de aplicação.
