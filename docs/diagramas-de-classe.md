# Diagramas de classe

## Modelo de domínio persistido

```mermaid
classDiagram
    class User {
        +int id
        +string name
        +string email
        +string passwordHash
        +UserRole role
    }

    class Region {
        +int id
        +string providerId
        +string name
        +string municipality
        +string state
        +bool isActive
    }

    class Category {
        +int id
        +string name
        +bool isActive
    }

    class Occurrence {
        +int id
        +string title
        +OccurrenceStatus status
        +bool validated
        +string description
        +string cover
        +float latitude
        +float longitude
        +DateTime createdAt
        +DateTime concludedAt
    }

    class FollowUp {
        +int id
        +int userId
        +int regionId
        +int categoryId
        +int occurrenceId
        +bool isActive
        +DateTime createdAt
    }

    class UserRole {
        <<enumeration>>
        CITIZEN
        MODERATOR
        ADMIN
    }

    class OccurrenceStatus {
        <<enumeration>>
        PENDING
        CONCLUDED
    }

    User "1" --> "0..*" Occurrence : cria
    Region "1" --> "0..*" Occurrence : localiza
    Category "1" --> "0..*" Occurrence : classifica
    User "1" --> "0..*" FollowUp : possui
    Region "0..1" --> "0..*" FollowUp : filtra
    Category "0..1" --> "0..*" FollowUp : filtra
    Occurrence "0..1" --> "0..*" FollowUp : acompanha
    User --> UserRole
    Occurrence --> OccurrenceStatus
```

## Serviços e dependências da aplicação

```mermaid
classDiagram
    class AuthController {
        +login(LoginDto)
    }

    class AuthService {
        +login(LoginDto)
    }

    class OccurrenceRegistrationController {
        +preflight(PreflightOccurrenceRegistrationDto)
    }

    class OccurrenceRegistrationService {
        +preflight(PreflightOccurrenceRegistrationDto)
        +validateForRegistration(PreflightOccurrenceRegistrationDto)
        +prepareOccurrence(CreateOccurrenceDto)
    }

    class OccurrencesController {
        +findAll()
        +findById(int id)
        +validate(int id)
        +conclude(int id)
    }

    class OccurrencesService {
        +findAll()
        +findById(int id)
        +validate(int id)
        +conclude(int id)
    }

    class MonitoringsController {
        +create(int userId, CreateMonitoringDto dto)
        +findAll(int userId)
        +findOne(int userId, int id)
    }

    class MonitoringsService {
        +create(int userId, CreateMonitoringDto dto)
        +notifyOnNewOccurrence(NewOccurrence occurrence)
        +findAllByUser(int userId)
        +findOneByUser(int userId, int id)
    }

    class RegionsService {
        +findAll()
        +search(string query)
        +verifyCoordinates(VerifyRegionCoordinatesDto dto)
        +activate(ActivateRegionDto dto)
        +activateExisting(int id)
        +deactivate(int id)
    }

    class CategoriesService {
        +findAll()
        +findAllActive()
        +findActiveById(int id)
        +create(CategoryNameDto dto)
        +update(int id, CategoryNameDto dto)
    }

    class NotificationService {
        +sendNotification(int userId, string subject, string message)
    }

    class EmailService {
        +sendEmail(string to, string subject, string message)
    }

    class MapasService {
        +reverseGeocode(Coordinates coordinates)
        +searchRegions(string query)
    }

    class OccurrenceNotifier {
        <<interface>>
        +notifyCompletion(int userId, string title) Promise~void~
    }

    class PrismaService
    class UserService

    AuthController --> AuthService
    AuthService --> UserService
    OccurrenceRegistrationController --> OccurrenceRegistrationService
    OccurrenceRegistrationService --> RegionsService
    OccurrenceRegistrationService --> CategoriesService
    OccurrencesController --> OccurrencesService
    OccurrencesService --> PrismaService
    OccurrencesService ..> OccurrenceNotifier : opcional
    MonitoringsController --> MonitoringsService
    MonitoringsService --> PrismaService
    MonitoringsService --> NotificationService
    NotificationService --> PrismaService
    NotificationService --> EmailService
    RegionsService --> MapasService
    RegionsService --> PrismaService
    CategoriesService --> PrismaService
```

## Classes e contratos de transporte de mapas

```mermaid
classDiagram
    class MapProvider {
        <<interface>>
        +reverseGeocode(Coordinates coordinates) Promise~MapLookupResult~
        +searchRegions(string query) Promise~RecognizedRegion[]~
    }

    class NominatimProvider {
        +reverseGeocode(Coordinates coordinates) Promise~MapLookupResult~
        +searchRegions(string query) Promise~RecognizedRegion[]~
    }

    class MapasService {
        +reverseGeocode(Coordinates coordinates) Promise~MapLookupResult~
        +searchRegions(string query) Promise~RecognizedRegion[]~
    }

    class Coordinates {
        <<data structure>>
        +number latitude
        +number longitude
    }

    class MapLookupResult {
        <<union>>
        +bool success
        +GeographicLocation location
        +string code
    }

    class GeographicLocation {
        <<data structure>>
        +Coordinates coordinates
        +string provider
        +string displayAddress
        +NeighborhoodCandidate neighborhood
        +string municipality
        +string state
        +string stateCode
        +string countryCode
    }

    class RecognizedRegion {
        <<data structure>>
        +string providerId
        +string name
        +string municipality
        +string state
    }

    NominatimProvider ..|> MapProvider
    MapasService --> MapProvider
    MapasService ..> Coordinates
    MapProvider ..> MapLookupResult
    MapProvider ..> RecognizedRegion
    MapLookupResult ..> GeographicLocation
    GeographicLocation --> Coordinates
```
