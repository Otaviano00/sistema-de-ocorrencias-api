import {Reflector} from '@nestjs/core';
import {Test} from '@nestjs/testing';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {RolesGuard} from '../auth/guard/roles.guard.js';
import {CreateMonitoringDto} from './dto/create-monitoring.dto.js';
import {MonitoringsController} from './monitorings.controller.js';
import {MonitoringsService} from './monitorings.service.js';

describe('MonitoringsController', () => {
  const service = {
    findAllByUser: vi.fn(),
    findOneByUser: vi.fn(),
    create: vi.fn(),
    cancel: vi.fn(),
  };
  let controller: MonitoringsController;
  let reflector: Reflector;
  let guard: RolesGuard;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module = await Test.createTestingModule({
      controllers: [MonitoringsController],
      providers: [
        Reflector,
        RolesGuard,
        {provide: MonitoringsService, useValue: service},
      ],
    }).compile();

    controller = module.get(MonitoringsController);
    reflector = module.get(Reflector);
    guard = module.get(RolesGuard);
  });

  it.each(['findAll', 'findOne', 'create'] as const)(
    'allows all authenticated roles on %s',
    method => {
      const roles = reflector.getAllAndOverride<string[] | undefined>('roles', [
        MonitoringsController.prototype[method],
        MonitoringsController,
      ]);
      expect(roles).toEqual([]);

      for (const role of ['CITIZEN', 'MODERATOR', 'ADMIN']) {
        const context = {
          getHandler: () => MonitoringsController.prototype[method],
          getClass: () => MonitoringsController,
          switchToHttp: () => ({getRequest: () => ({user: {id: 1, role}})}),
        };
        expect(guard.canActivate(context as never)).toBe(true);
      }
    },
  );

  it('delegates listing, retrieval and creation using authenticated user id', async () => {
    const req = {user: {id: 7, role: 'CITIZEN'}};
    service.findAllByUser.mockResolvedValue([{id: 1}]);
    service.findOneByUser.mockResolvedValue({id: 1, userId: 7});
    service.create.mockResolvedValue({id: 2, userId: 7, regionId: 1});

    await expect(controller.findAll(req)).resolves.toEqual([{id: 1}]);
    expect(service.findAllByUser).toHaveBeenCalledExactlyOnceWith(7);

    await expect(controller.findOne(req, 1)).resolves.toEqual({
      id: 1,
      userId: 7,
    });
    expect(service.findOneByUser).toHaveBeenCalledExactlyOnceWith(7, 1);

    await expect(
      controller.create(req, {regionId: 1} as CreateMonitoringDto),
    ).resolves.toEqual({
      id: 2,
      userId: 7,
      regionId: 1,
    });
    expect(service.create).toHaveBeenCalledExactlyOnceWith(7, {regionId: 1});
  });
});
