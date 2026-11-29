import {Reflector} from '@nestjs/core';
import {Test} from '@nestjs/testing';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {RolesGuard} from '../auth/guard/roles.guard.js';
import {OccurrencesController} from './occurrences.controller.js';
import {OccurrencesService} from './occurrences.service.js';

describe('OccurrencesController', () => {
  const service = {validate: vi.fn(), conclude: vi.fn()};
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

  it('restricts conclusion to moderators and delegates it to the service', async () => {
    const occurrence = {
      id: 7,
      status: 'CONCLUDED',
      validated: true,
      concludedAt: new Date('2026-11-29T12:00:00.000Z'),
    };
    service.conclude.mockResolvedValue(occurrence);

    expect(
      reflector.get('roles', OccurrencesController.prototype.conclude),
    ).toEqual(['MODERATOR']);
    await expect(controller.conclude(7, {})).resolves.toEqual(occurrence);
    expect(service.conclude).toHaveBeenCalledExactlyOnceWith(7);
  });
});
