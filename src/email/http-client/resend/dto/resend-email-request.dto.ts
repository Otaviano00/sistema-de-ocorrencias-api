/**
 * Request payload sent to the Resend `/emails` API endpoint.
 *
 * **Structural invariant:**
 * - `from`, `subject`, and `html` are non-empty strings, and `to` is a
 *   non-empty array of recipient email addresses.
 */
export class ResendEmailRequestDTO {
  /** Formatted sender address (`Name <email>`). */
  from: string;
  /** List of recipient email addresses. */
  to: string[];
  /** Email subject line. */
  subject: string;
  /** HTML body of the email. */
  html: string;
}
