import {Injectable} from '@nestjs/common';
import {HttpClient, InjectHttpClient} from '@nestjs/http-client';
import {ResendEmailResponseDTO} from './http-client/resend/dto/resend-email-response.dto.js';
import {ResendEmailRequestDTO} from './http-client/resend/dto/resend-email-request.dto.js';
import {ConfigService} from '@nestjs/config';
import {randomUUID} from 'node:crypto';

/**
 * Service responsible for sending transactional emails through the Resend API.
 *
 * **Structural invariant:**
 * - `this.resend` is a valid `HttpClient` configured for the Resend API.
 * - `this.config` is a valid `ConfigService` providing `EMAIL_FROM`.
 */
@Injectable()
export class EmailService {
  /**
   * Initializes the email service.
   *
   * @param resend Named `'resend'` HTTP client.
   * @param config {@link ConfigService} used to read sender configuration.
   *
   * **Input assertion (precondition):**
   * - `resend != null` and `config != null`.
   *
   * **Output assertion (postcondition):**
   * - `this.resend === resend` and `this.config === config`.
   */
  constructor(
    @InjectHttpClient('resend') private readonly resend: HttpClient,
    private readonly config: ConfigService,
  ) {}

  /**
   * Sends an email via the Resend `/emails` endpoint with an idempotency key.
   *
   * @param to Recipient email address.
   * @param subject Email subject line.
   * @param body HTML content of the email.
   * @param idempotencyKey Optional idempotency key; defaults to a generated
   * UUID-prefixed key.
   * @returns Promise that resolves when the Resend API accepts the request.
   *
   * **Input assertion (precondition):**
   * - `to` is a valid email address, `subject` and `body` are strings, and
   *   `EMAIL_FROM` is configured in `this.config`.
   *
   * **Output assertion (postcondition):**
   * - Sends a `POST /emails` request with header `Idempotency-Key` set to
   *   `idempotencyKey` and JSON body produced by `createRequest`.
   */
  async sendEmail(
    to: string,
    subject: string,
    body: string,
    idempotencyKey = `send-email:${randomUUID()}`,
  ): Promise<void> {
    const request = this.createRequest(to, subject, body);

    await this.resend.post<ResendEmailResponseDTO>('/emails', {
      headers: {'Idempotency-Key': idempotencyKey},
      json: request,
    });
  }

  private createRequest(
    to: string,
    subject: string,
    body: string,
  ): ResendEmailRequestDTO {
    return {
      from: `Zelar <${this.config.getOrThrow<string>('EMAIL_FROM')}>`,
      to: [to],
      subject: subject,
      html: body,
    };
  }
}
