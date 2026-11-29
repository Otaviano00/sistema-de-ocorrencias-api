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

import {BadRequestException} from '@nestjs/common';
import {OccurrencesController} from './occurrences.controller.js';
import {OccurrencesService} from './occurrences.service.js';
import {describe, expect, it, vi} from 'vitest';

describe('OccurrencesController', () => {
  it('delegates creation with the authenticated id and idempotency key', async () => {
    const created = {id: 9, status: 'PENDING'};
    const service = {create: vi.fn().mockResolvedValue(created)};
    const controller = new OccurrencesController(
      service as unknown as OccurrencesService,
    );
    const dto = {title: 'Via danificada'};

    await expect(
      controller.create(dto as never, 'request-1', {user: {id: 10}} as never),
    ).resolves.toBe(created);
    expect(service.create).toHaveBeenCalledExactlyOnceWith(
      10,
      dto,
      'request-1',
    );
  });

  it.each([undefined, '', ' '.repeat(3), 'x'.repeat(129)])(
    'rejects invalid idempotency key %j',
    key => {
      const controller = new OccurrencesController({} as OccurrencesService);
      expect(() =>
        controller.create(
          {} as never,
          key as string,
          {
            user: {id: 10},
          } as never,
        ),
      ).toThrow(BadRequestException);
    },
  );

