import {Reflector} from '@nestjs/core';
import {Test} from '@nestjs/testing';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {RolesGuard} from '../auth/guard/roles.guard.js';
import {OccurrencesController} from './occurrences.controller.js';
import {OccurrencesService} from './occurrences.service.js';

describe('OccurrencesController', () => {
  const service = {validate: vi.fn()};
  let controller: OccurrencesController;
  let reflector: Reflector;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module = await Test.createTestingModule({
      controllers: [OccurrencesController],
      providers: [
        Reflector,
        RolesGuard,
        {provide: OccurrencesService, useValue: service},
      ],
    }).compile();
    controller = module.get(OccurrencesController);
    reflector = module.get(Reflector);
  });

  it('restricts validation to moderators', () => {
    expect(
      reflector.get('roles', OccurrencesController.prototype.validate),
    ).toEqual(['MODERATOR']);
  });

  it('delegates validation to the service', async () => {
    const occurrence = {id: 7, status: 'PENDING', validated: true};
    service.validate.mockResolvedValue(occurrence);

    await expect(controller.validate(7, {})).resolves.toEqual(occurrence);
    expect(service.validate).toHaveBeenCalledExactlyOnceWith(7);
  });
});
