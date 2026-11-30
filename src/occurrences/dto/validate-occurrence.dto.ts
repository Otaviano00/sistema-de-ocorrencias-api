/**
 * Empty request body DTO for occurrence moderation transitions (`validate` and
 * `conclude`).
 *
 * **Structural invariant:**
 * - Accepts an empty JSON object `{}` without unexpected properties when
 *   validated by `ValidationPipe`.
 */
export class ValidateOccurrenceDto {}
