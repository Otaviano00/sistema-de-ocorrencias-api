import {Module} from '@nestjs/common';
import {ConfigModule} from '@nestjs/config';
import {HttpClientModule} from '@nestjs/http-client';
import {MapProvider} from './maps.provider.js';
import {MapasService} from './maps.service.js';
import {NominatimClientConfig} from './nominatim/nominatim-client.config.js';
import {NominatimProvider} from './nominatim/nominatim.provider.js';

/**
 * Module responsible for geographic lookup and reverse geocoding integration.
 *
 * Registers the `'nominatim'` HTTP client, binds {@link MapProvider} to
 * {@link NominatimProvider}, and exports {@link MapasService}.
 *
 * **Structural invariant:**
 * - {@link MapasService} always resolves a valid {@link MapProvider}
 *   implementation backed by the configured Nominatim HTTP client.
 */
@Module({
  imports: [
    HttpClientModule.registerAsync({
      name: 'nominatim',
      imports: [ConfigModule],
      useClass: NominatimClientConfig,
    }),
  ],
  providers: [
    MapasService,
    NominatimProvider,
    {provide: MapProvider, useExisting: NominatimProvider},
  ],
  exports: [MapasService],
})
export class MapsModule {}
