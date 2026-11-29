import {describe, expect, it, vi} from 'vitest';
import {OccurrenceRegistrationController} from './occurrence-registration.controller.js';
import {OccurrenceRegistrationService} from './occurrence-registration.service.js';

describe('OccurrenceRegistrationController', () => {
  it('delegates registration preflight to the service', async () => {
    const result = {allowed: true};
    const service = {preflight: vi.fn().mockResolvedValue(result)};
    const controller = new OccurrenceRegistrationController(
      service as unknown as OccurrenceRegistrationService,
    );
    const dto = {latitude: -15.763, longitude: -47.878, categoryId: 2};

    await expect(controller.preflight(dto)).resolves.toBe(result);
    expect(service.preflight).toHaveBeenCalledExactlyOnceWith(dto);
  });
});
