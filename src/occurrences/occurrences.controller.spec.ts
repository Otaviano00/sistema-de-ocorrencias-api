import {Reflector} from '@nestjs/core';
import {Test} from '@nestjs/testing';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {RolesGuard} from '../auth/guard/roles.guard.js';
import {OccurrencesController} from './occurrences.controller.js';
import {OccurrencesService} from './occurrences.service.js';

describe('OccurrencesController', () => {
  const service = {
    validate: vi.fn(),
    conclude: vi.fn(),
    create: vi.fn(),
    getStatistics: vi.fn(),
  };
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
    await expect(controller.validate(7, {} as never)).resolves.toEqual(
      occurrence,
    );
    expect(service.validate).toHaveBeenCalledExactlyOnceWith(7);
  });

  it('delegates statistics filters to the service', async () => {
    const filters = {from: '2026-11-01', regionId: 4};
    const result = {summary: {total: 2}};
    service.getStatistics.mockResolvedValue(result);

    await expect(controller.getStatistics(filters)).resolves.toBe(result);
    expect(service.getStatistics).toHaveBeenCalledExactlyOnceWith(filters);
  });

  it('restricts conclusion to moderators and delegates it', async () => {
    const occurrence = {id: 7, status: 'CONCLUDED', validated: true};
    service.conclude.mockResolvedValue(occurrence);
    expect(
      reflector.get('roles', OccurrencesController.prototype.conclude),
    ).toEqual(['MODERATOR']);
    await expect(controller.conclude(7, {} as never)).resolves.toEqual(
      occurrence,
    );
    expect(service.conclude).toHaveBeenCalledExactlyOnceWith(7);
  });

  it('delegates creation with the authenticated author and no key', async () => {
    const created = {id: 9, status: 'PENDING'};
    service.create.mockResolvedValue(created);
    const dto = {title: 'Via danificada'};

    await expect(
      controller.create(dto as never, undefined, {user: {id: 10}} as never),
    ).resolves.toBe(created);
    expect(service.create).toHaveBeenCalledExactlyOnceWith(dto, 10);
  });
});
