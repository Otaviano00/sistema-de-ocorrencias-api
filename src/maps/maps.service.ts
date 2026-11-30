import {Injectable} from '@nestjs/common';
import {MapProvider} from './maps.provider.js';
import type {
  Coordinates,
  MapLookupResult,
  RecognizedRegion,
} from './maps.contract.js';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 1000;

/**
 * Service responsible for region search and cached reverse geocoding through
 * the configured {@link MapProvider}.
 *
 * **Structural invariant:**
 * - `this.provider` references a valid {@link MapProvider} instance.
 * - `this.cache` holds at most `CACHE_MAX_ENTRIES` (1000) successful
 *   {@link MapLookupResult} entries, each with a 24-hour TTL.
 */
@Injectable()
export class MapasService {
  private readonly cache = new Map<
    string,
    {result: MapLookupResult; expiresAt: number}
  >();

  /**
   * Initializes the maps service.
   *
   * @param provider {@link MapProvider} implementation injected by NestJS.
   *
   * **Input assertion (precondition):**
   * - `provider != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.provider === provider`.
   */
  constructor(private readonly provider: MapProvider) {}

  /**
   * Searches candidate geographic regions matching a query string.
   *
   * @param query Search query text.
   * @returns Promise resolving to recognized regions from the provider.
   *
   * **Input assertion (precondition):**
   * - `query` is a non-empty string.
   *
   * **Output assertion (postcondition):**
   * - Delegates to `provider.searchRegions(query)` and returns its result.
   */
  searchRegions(query: string): Promise<RecognizedRegion[]> {
    return this.provider.searchRegions(query);
  }

  /**
   * Resolves geographic location details for a WGS84 coordinate pair, using an
   * in-memory LRU-bounded TTL cache for successful lookups.
   *
   * @param coordinates WGS84 `{latitude, longitude}` pair.
   * @returns Promise resolving to {@link MapLookupResult}.
   * @throws {Error} When `coordinates` is null, non-finite, or outside valid
   * WGS84 bounds (`|latitude| > 90` or `|longitude| > 180`).
   *
   * **Input assertion (precondition):**
   * - `coordinates != null`, `Number.isFinite(latitude)`,
   *   `Number.isFinite(longitude)`, `|latitude| <= 90`, and `|longitude| <= 180`.
   *
   * **Output assertion (postcondition):**
   * - On invalid coordinates, throws `Error('Invalid coordinates')` without
   *   calling `provider`.
   * - On cache hit (unexpired entry), returns the cached `MapLookupResult`.
   * - On cache miss/expiration, queries `provider.reverseGeocode(coordinates)`,
   *   caches the result iff `result.success === true` (evicting the oldest
   *   entry if `cache.size >= 1000`), and returns `result`.
   */
  async reverseGeocode(coordinates: Coordinates): Promise<MapLookupResult> {
    if (
      coordinates === null ||
      !Number.isFinite(coordinates.latitude) ||
      !Number.isFinite(coordinates.longitude) ||
      Math.abs(coordinates.latitude) > 90 ||
      Math.abs(coordinates.longitude) > 180
    ) {
      throw new Error('Invalid coordinates');
    }

    const key = `${coordinates.latitude},${coordinates.longitude}`;
    const cached = this.cache.get(key);

    if (cached && cached.expiresAt > Date.now()) return cached.result;

    this.cache.delete(key);
    const result = await this.provider.reverseGeocode(coordinates);
    if (result.success) {
      if (this.cache.size >= CACHE_MAX_ENTRIES) {
        const oldestKey = this.cache.keys().next().value;
        if (oldestKey !== undefined) this.cache.delete(oldestKey);
      }
      this.cache.set(key, {result, expiresAt: Date.now() + CACHE_TTL_MS});
    }
    return result;
  }
}
