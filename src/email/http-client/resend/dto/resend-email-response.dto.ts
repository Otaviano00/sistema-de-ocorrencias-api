/**
 * Response payload returned by the Resend `/emails` API endpoint.
 *
 * **Structural invariant:**
 * - `id` is the unique message identifier assigned by Resend.
 */
export class ResendEmailResponseDTO {
  /** Unique identifier of the queued email in Resend. */
  id: string;
}
