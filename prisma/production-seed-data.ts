export const PRODUCTION_CATEGORIES = [
  {name: 'Buraco na Via'},
  {name: 'Iluminação Pública'},
  {name: 'Acúmulo de Lixo'},
] as const;

export const PRODUCTION_REGIONS = [
  {
    providerId: 'seed-plano-piloto',
    name: 'Plano Piloto',
    municipality: 'Brasília',
    state: 'Distrito Federal',
    coordinates: {latitude: -15.7942287, longitude: -47.8821658},
  },
  {
    providerId: 'seed-taguatinga',
    name: 'Taguatinga',
    municipality: 'Brasília',
    state: 'Distrito Federal',
    coordinates: {latitude: -15.833537, longitude: -48.056637},
  },
  {
    providerId: 'seed-ceilandia',
    name: 'Ceilândia',
    municipality: 'Brasília',
    state: 'Distrito Federal',
    coordinates: {latitude: -15.817, longitude: -48.108},
  },
  {
    providerId: 'seed-samambaia',
    name: 'Samambaia',
    municipality: 'Samambaia',
    state: 'Distrito Federal',
    coordinates: {latitude: -15.88593, longitude: -48.10998},
  },
] as const;
