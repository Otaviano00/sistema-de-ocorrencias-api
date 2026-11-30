# Contrato de categorias - HU06.1

## Consultar categorias

`GET /categories` é público e retorna todas as categorias, inclusive inativas,
ordenadas por nome. O formato de cada item é:

```json
{"id": 1, "name": "Iluminação", "isActive": true}
```

## Criar e modificar categorias

- `POST /categories` cria uma categoria ativa (`isActive: true`).
- `PATCH /categories/:id` modifica o nome, o estado `isActive` ou ambos.
- Ambas as operações exigem um token JWT com papel `ADMIN`.

Corpo para edição do nome:

```json
{"name": "Iluminação"}
```

Corpo para ativar ou desativar:

```json
{"isActive": false}
```

`name`, quando enviado, é obrigatório, não vazio após remoção de espaços nas
extremas e possui no máximo 100 caracteres. `isActive` deve ser booleano. PATCH
sem nenhum desses campos retorna HTTP 400. Um identificador inexistente retorna
HTTP 404. Campos adicionais são rejeitados pela validação global.

# Contrato de mapas — BASE-MAPA

O `MapsModule` exporta `MapasService`, que usa o `MapProvider` injetável.
A implementação padrão é `NominatimProvider`. Os tipos aprovados estão em
`src/maps/maps.contract.ts`. Este contrato é interno; endpoints e regras
territoriais pertencem às HU07.1/HU07.2.

## Entrada e saída

```ts
reverseGeocode(coordinates: Coordinates): Promise<MapLookupResult>
```

Recebe coordenadas WGS84 do navegador: latitude em [-90, 90] e longitude em
[-180, 180], inclusive. Rejeita strings, NaN e infinitos; zero é válido.

Exemplo ilustrativo, sem consulta real:

```json
{
  "success": true,
  "location": {
    "coordinates": { "latitude": -15.7939, "longitude": -47.8828 },
    "provider": "nominatim",
    "displayAddress": "Brasília, Distrito Federal, Brasil",
    "neighborhood": null,
    "municipality": "Brasília",
    "state": "Distrito Federal",
    "stateCode": "BR-DF",
    "countryCode": "br"
  }
}
```

Preserva o GPS original, sem arredondamento nem substituição pelas coordenadas
do objeto encontrado. Campos ausentes são `null`. Resultados do cache são
reutilizados e devem ser tratados como somente leitura pelo consumidor.

| Campo | Origem no Nominatim |
| --- | --- |
| `displayAddress` | `display_name` |
| `municipality` | Primeiro texto não vazio de `city`, `town`, `village`, `municipality` |
| `state` | `address.state` |
| `stateCode` | `address['ISO3166-2-lvl4']` |
| `countryCode` | `address.country_code`, em minúsculas |
| `neighborhood` | `{ name, sourceField }`, usando `suburb` ou `neighbourhood` |

Valores não textuais são ignorados. Se os campos de bairro divergirem, ignorando
caixa e espaços nas extremidades, retorna `null`; se forem iguais, usa `suburb`.
Não usa `city_district` como bairro. O candidato não comprova atendimento:
contexto, confiança e região ativa serão verificados nas HUs de regiões.
O `place_id` do endereço não deve ser usado como identificador do bairro.

## Falhas

```json
{ "success": false, "code": "MAP_PROVIDER_UNAVAILABLE" }
```

| Código | Situação |
| --- | --- |
| `INVALID_COORDINATES` | Entrada inválida; não consulta o provedor |
| `LOCATION_NOT_FOUND` | `Unable to geocode` em HTTP 200 ou 404 |
| `MAP_PROVIDER_UNAVAILABLE` | Timeout, rede, HTTP, resposta inválida ou limite local/externo |

Endereço sem bairro é sucesso com `neighborhood: null`. A resposta externa precisa
ter `lat`/`lon` válidos. `address` pode estar ausente, mas, se presente, deve ser
um objeto. Erros inesperados continuam sendo exceções; os futuros endpoints
definirão o envelope HTTP público.

## Configuração e limites

Acrescente ao `.env` as variáveis de `.env.maps.example`, preservando as demais:

| Variável | Regra |
| --- | --- |
| `NOMINATIM_API_URL` | Obrigatória: URL base HTTP(S) do Nominatim, sem `/reverse`, query ou fragmento |
| `NOMINATIM_USER_AGENT` | Obrigatória: identificação em uma linha; use nome/versão e contato real |
| `NOMINATIM_TIMEOUT_MS` | Inteiro positivo; padrão 5000 milissegundos |

O serviço público não exige chave. Para trocar o endpoint compatível, altere o
ambiente e reinicie a API, sem recompilar. Usa `jsonv2`, `addressdetails=1`,
`accept-language=pt-BR`, `zoom=18` e `layer=address`, sem retries ou redirects.

O cache guarda até 1000 respostas bem-sucedidas por 24 horas, em memória, usando
coordenadas exatas. Remove a mais antiga ao encher e não armazena falhas. Há
intervalo de 1,1 segundo e uma única consulta em andamento; outra consulta sem
cache durante o bloqueio recebe `MAP_PROVIDER_UNAVAILABLE`, sem fila ou
compartilhamento de consultas pendentes. HTTP 403, 429 e 503 impõem pausa mínima
de 60 segundos; `Retry-After` pode estendê-la. O cache continua disponível.

O módulo atende **uma única instância/processo**. Reiniciar limpa cache e limite;
múltiplas instâncias exigem controle compartilhado ou outro provedor. Leia a
[política pública](https://operations.osmfoundation.org/policies/nominatim/):
o limite vale para todos os usuários somados; não usar autocomplete, varreduras
ou enviar dados pessoais/confidenciais. Para GPS associado a pessoas, use
instância própria ou provedor com contrato apropriado.

## Uso e verificação

O módulo consumidor importa `MapsModule`, injeta `MapasService` pelo construtor
e chama `reverseGeocode`. Nos testes, substitua `MapProvider` por mock.
O Angular pode manter Leaflet; GPS e permissão pertencem ao navegador.
O cadastro não usa seleção manual de ponto. A interface deve atribuir os dados
[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
Os tiles possuem [política própria](https://operations.osmfoundation.org/policies/tiles/).

```bash
npm test -- src/maps
npm run build
npm run lint
```

## Regiões administrativas

- `GET /regions`: público; retorna regiões persistidas, ativas e inativas.
- `GET /regions/search?q=...`: somente administrador; consulta Nominatim e retorna
  apenas bairros reconhecidos com `providerId`, nome, município e estado.
- `POST /regions`: somente administrador; ativa um candidato obtido na busca,
  persistindo seu `providerId` e contexto geográfico validados por formato.
- `PATCH /regions/:id`: somente administrador; corpo `{ "isActive": boolean }`
  para ativar ou desativar sem apagar ocorrências existentes.

A chave estável do provedor é persistida em `provider_id`; município e estado
impedem que bairros homônimos sejam tratados como a mesma região de atendimento.

Os testes usam mocks e MSW, sem Nominatim real ou banco. Referências:
[reverse](https://nominatim.org/release-docs/latest/api/Reverse/),
[search](https://nominatim.org/release-docs/latest/api/Search/) e
[formatos e identificadores](https://nominatim.org/release-docs/latest/api/Output/).

## Verificação territorial do registro

- `POST /regions/check`: exige autenticação e recebe
  `{ "latitude": number, "longitude": number }`.
- Responde HTTP 200 com `allowed: true`, a região atendida e o contexto retornado
  pelo provedor quando o bairro ou município corresponde a uma região ativa.
- Quando o cadastro deve ser bloqueado após processar as coordenadas, responde
  HTTP 422 com `allowed: false` e `reason` igual a `LOCATION_NOT_FOUND`,
  `INCONCLUSIVE_NEIGHBORHOOD` ou `REGION_NOT_ATTENDED`.
- Falha de consulta ao provedor externo responde HTTP 502 com
  `reason: EXTERNAL_FAILURE`.
- Coordenadas inválidas ou campos adicionais retornam HTTP 400.

## Pré-validação territorial e de categoria - HU01.2

- `GET /categories/active`: exige autenticação e retorna somente categorias com
  `isActive: true`, ordenadas por nome. A listagem administrativa pública
  `GET /categories` permanece inalterada e continua incluindo categorias inativas.
- `POST /occurrence-registration/preflight`: exige autenticação e recebe:

```json
{
  "latitude": -15.763,
  "longitude": -47.878,
  "categoryId": 2
}
```

Os três campos são obrigatórios. Latitude e longitude seguem os limites WGS84,
`categoryId` deve ser inteiro positivo e campos adicionais são rejeitados com
HTTP 400. A categoria é validada antes da consulta territorial: identificador
inexistente retorna HTTP 404 e categoria inativa retorna HTTP 400.

A resposta de sucesso usa HTTP 200:

```json
{
  "allowed": true,
  "region": {
    "id": 1,
    "providerId": "123",
    "name": "Asa Norte",
    "municipality": "Brasília",
    "state": "Distrito Federal",
    "isActive": true
  },
  "category": {"id": 2, "name": "Buraco na via", "isActive": true},
  "location": {
    "neighborhood": "Asa Norte",
    "municipality": "Brasília",
    "state": "Distrito Federal",
    "displayAddress": "Asa Norte, Brasília, Distrito Federal, Brasil"
  }
}
```

Uma região não atendida, inativa, não encontrada ou inconclusiva retorna HTTP 422.
Falha externa do serviço de mapas retorna HTTP 502. O corpo preserva `allowed: false`,
`reason` e `message` de `RegionsService.verifyCoordinates`, além do contexto
geográfico quando disponível.

`OccurrenceRegistrationService` é exportado para módulos de cadastro definitivo.
Eles devem chamar `validateForRegistration(dto)` imediatamente antes da criação
para repetir a consulta territorial e a validação da categoria. O retorno contém
somente coordenadas originais e os `regionId`/`categoryId` persistíveis confirmados
pelo backend, evitando confiar em identificadores ou uma pré-validação anterior
enviados pela interface.

## Dados preparados para cadastro de ocorrência - HU01.3

`CreateOccurrenceDto` define o contrato consumido internamente pelo cadastro
final. Esta entrega não publica um `POST` concorrente; a definição da rota final
continua sob responsabilidade de HU01.4. O objeto contém `title`, `description`,
`categoryId`, `latitude` e `longitude`. `title` e `description` são obrigatórios,
não vazios após `trim`, com limites de 120 e 2000 caracteres, respectivamente.
Categoria e coordenadas seguem as mesmas regras da pré-validação.

`POST /occurrences` aceita JSON sem imagem ou `multipart/form-data` com um único
campo `image`; os demais campos mantêm os mesmos nomes. O arquivo é recebido em
memória pelo Multer e validado pelo backend:

```ts
{
  originalname: string;
  mimetype: 'image/jpeg' | 'image/png' | 'image/webp';
  size: number;
  buffer: Buffer;
}
```

São aceitos JPEG, PNG e WebP com tamanho maior que zero e no máximo 5 MiB. MIME
não permitido retorna HTTP 400 e arquivo acima do limite retorna HTTP 413. Não se
valida conteúdo visual ou assinatura binária. Nesta entrega, o backend preserva
`originalname` no campo `cover`; armazenamento durável e URL pública pertencem a
uma evolução de infraestrutura. Campos adicionais continuam rejeitados pelo
`ValidationPipe` global.

`OccurrenceRegistrationService.prepareOccurrence(dto)` remove espaços das
extremidades e chama `validateForRegistration` imediatamente, repetindo a
validação de categoria ativa e região atendida. O resultado entrega apenas
coordenadas originais, IDs confirmados, textos normalizados e a imagem opcional.
A persistência e a autorização continuam fora deste método. O campo Prisma
`title` já existe no modelo base de dados e é preenchido pela futura etapa de
criação.

## Contrato de monitoramentos - HU04.1

- `POST /monitorings`: autenticado; recebe `regionId`, `categoryId` ou ambos.
  Ao menos um critério é obrigatório e a região ou categoria selecionada deve
  existir e estar ativa. Monitoramentos duplicados retornam HTTP 409.
- `GET /monitorings`: autenticado; retorna apenas monitoramentos ativos do usuário
  autenticado, ordenados do mais recente para o mais antigo.
- `GET /monitorings/:id`: autenticado; retorna o monitoramento somente ao
  proprietário, HTTP 403 para outro usuário e HTTP 404 quando não existe.

# Ocorrências no mapa — HU02.1

`GET /occurrences` é público e retorna HTTP 200 com a lista de marcadores.
Cada item traz apenas `id`, `latitude`, `longitude` e `status`:

```json
[
  {
    "id": 1,
    "latitude": -15.7942287,
    "longitude": -47.8821658,
    "status": "PENDING"
  }
]
```

`status` pode ser `PENDING` ou `CONCLUDED`. A lista inclui ocorrências de
categorias e regiões inativas. Quando não há registros, a API retorna `[]`.
Para abrir um marcador, use seu `id` na consulta de detalhe.

# Estatísticas de ocorrências

`GET /occurrences/statistics` é público e calcula os dados a partir das
ocorrências persistidas. Os filtros são opcionais:

- `from` e `to`: datas no formato `YYYY-MM-DD`; ambas inclusivas.
- `regionId`: inteiro positivo da região.
- `status`: `PENDING` ou `CONCLUDED`.

Quando `from` for posterior a `to`, a API retorna HTTP 400. A resposta contém
contagens gerais, evolução mensal, distribuição por categoria e por região:

```json
{
  "summary": {
    "total": 12,
    "pending": 8,
    "concluded": 4,
    "completionRate": 33.33333333333333
  },
  "evolution": [
    {"period": "2026-11", "total": 12, "pending": 8, "concluded": 4}
  ],
  "categories": [{"id": 2, "name": "Buraco na Via", "total": 7}],
  "regions": [
    {
      "id": 1,
      "name": "Plano Piloto",
      "total": 12,
      "pending": 8,
      "concluded": 4
    }
  ]
}
```

Quando não houver ocorrências para os filtros, os totais serão zero e as listas
serão vazias.

## Exportar estatísticas em PDF — HU05.3

`GET /occurrences/statistics/pdf` é público e aceita os mesmos filtros de
`GET /occurrences/statistics`. A resposta HTTP 200 tem
`Content-Type: application/pdf` e
`Content-Disposition: attachment; filename="estatisticas.pdf"`. O documento
lista os filtros aplicados, o resumo, a distribuição por categoria e por região
ou, sem resultados, a mensagem "Nenhuma ocorrência encontrada para os filtros
aplicados.". Filtros inválidos ou `from` posterior a `to` retornam HTTP 400.

# Detalhe de ocorrência — HU02.2

`GET /occurrences/:id` é público. O parâmetro `id` é um inteiro de `1` a
`2147483647`. Para uma ocorrência existente, a API retorna HTTP 200:

```json
{
  "id": 1,
  "title": "Buraco no Eixo Monumental",
  "description": "Buraco profundo próximo à faixa de pedestres.",
  "validated": false,
  "category": "Buraco na Via",
  "region": "Plano Piloto",
  "latitude": -15.7942287,
  "longitude": -47.8821658,
  "status": "PENDING",
  "cover": null
}
```

`category` e `region` são os nomes da categoria e da região. `status` pode ser
`PENDING` ou `CONCLUDED`. `cover` é o nome original da foto ou `null` quando
não há foto; quando não for `null`, a imagem está em `GET /occurrences/:id/cover`.

## Imagem da ocorrência

`GET /occurrences/:id/cover` é público e retorna os bytes da foto enviada no
cadastro (`image` multipart em `POST /occurrences`, salva no banco), com o
`Content-Type` original (`image/jpeg`, `image/png` ou `image/webp`) e
`Cache-Control: public, max-age=86400`. Retorna HTTP 400 para `id` inválido e
HTTP 404 ("Imagem da ocorrência não encontrada") quando não há imagem salva.

| Código HTTP | Situação |
| --- | --- |
| `400` | O `id` não é um inteiro ou está fora do intervalo aceito. |
| `404` | O `id` é válido, mas não há ocorrência correspondente. |

A resposta inclui `title` e `validated`. O campo `validated` indica a revisão do
moderador sem substituir o status do atendimento.
# Contrato de validação de ocorrências - HU10.1

`PATCH /occurrences/:id/validate` exige um token JWT com papel `MODERATOR`.
Não recebe corpo: campos enviados retornam HTTP 400. O recurso define o atributo
`validated` como `true` sem alterar `status`; uma ocorrência validada permanece
`PENDING` até que outro fluxo conclua o atendimento.

A operação é idempotente: repetir a chamada em uma ocorrência pendente já
validada retorna HTTP 200 sem nova atualização. Ocorrência inexistente retorna
HTTP 404. Ocorrência `CONCLUDED`, validada ou não, retorna HTTP 409 e não pode
ser validada novamente. As respostas usam o registro completo da ocorrência.

Exemplo de resposta:

```json
{
  "id": 7,
  "title": "Buraco na via",
  "status": "PENDING",
  "validated": true
}
```
## Notificações para novas ocorrências - HU04.2

- `MonitoringsService.notifyOnNewOccurrence(occurrence)` é o contrato interno que
  o fluxo de criação de ocorrências chama somente depois que a nova ocorrência foi
  persistida com sucesso. Fluxos de atualização não chamam esse método, portanto
  alterações em ocorrências existentes não geram estes alertas.
- O método considera monitoramentos ativos por critérios (`occurrenceId: null`).
  Região ou categoria sozinha corresponde ao valor da nova ocorrência; quando os
  dois critérios estão configurados, ambos precisam corresponder. Monitoramentos
  de ocorrências específicas não participam.
- Usuários com mais de um monitoramento correspondente recebem uma única
  notificação. O envio usa `NotificationService`, que localiza o email do usuário
  e delega a entrega ao `EmailService`.
- Sem destinatários correspondentes, o método conclui sem enviar emails. Falhas de
  consulta ou envio são propagadas ao chamador.

# Conclusão de ocorrência - HU10.3

`PATCH /occurrences/:id/conclude` exige um token JWT com papel `MODERATOR` e não
recebe corpo. Campos enviados retornam HTTP 400. A ocorrência deve existir, estar
com `status: PENDING` e com `validated: true`. Quando essas condições são atendidas,
a API altera atomicamente `status` para `CONCLUDED` e define `concludedAt` com o
instante da transição.

Uma ocorrência inexistente retorna HTTP 404. Ocorrência não validada ou já
concluída retorna HTTP 409; repetir a conclusão também retorna HTTP 409. A
resposta HTTP 200 usa o registro completo, inclusive o timestamp ISO-8601.

```json
{
  "id": 7,
  "title": "Buraco na via",
  "status": "CONCLUDED",
  "validated": true,
  "concludedAt": "2026-11-29T12:00:00.000Z"
}
```

A notificação de conclusão é best-effort e desacoplada por um `OccurrenceNotifier`
opcional. A ausência ou falha do serviço de notificação não altera nem reverte a
persistência concluída. Quando HU03.2 estiver disponível, o módulo consumidor pode
fornecer o token `OCCURRENCE_NOTIFIER` adaptando `NotificationService`.


## Confirmar o registro - HU01.4

`POST /occurrences` exige autenticação e recebe um corpo `CreateOccurrenceDto`,
sem chave de idempotência. A API revalida região e categoria, registra a ocorrência
como `PENDING`, associa o usuário autenticado e retorna a entidade persistida.
Após a persistência, os monitoramentos correspondentes são notificados uma única
vez por destinatário.
