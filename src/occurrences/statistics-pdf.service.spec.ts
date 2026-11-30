import {BadRequestException} from '@nestjs/common';
import {describe, expect, it, vi} from 'vitest';
import type {OccurrencesService} from './occurrences.service.js';
import {
  StatisticsPdfService,
  buildStatisticsReport,
} from './statistics-pdf.service.js';

type Statistics = Awaited<ReturnType<OccurrencesService['getStatistics']>>;

const statistics: Statistics = {
  summary: {total: 3, pending: 2, concluded: 1, completionRate: 100 / 3},
  evolution: [{period: '2026-11', total: 3, pending: 2, concluded: 1}],
  categories: [
    {id: 2, name: 'Vias', total: 2},
    {id: 5, name: 'Iluminação', total: 1},
  ],
  regions: [
    {id: 4, name: 'Asa Norte', total: 2, pending: 1, concluded: 1},
    {id: 7, name: 'Taguatinga', total: 1, pending: 1, concluded: 0},
  ],
};

const empty: Statistics = {
  summary: {total: 0, pending: 0, concluded: 0, completionRate: 0},
  evolution: [],
  categories: [],
  regions: [],
};

describe('buildStatisticsReport', () => {
  it('describes the applied filters, summary, categories and regions', () => {
    const report = buildStatisticsReport(statistics, {
      from: '2026-11-01',
      to: '2026-11-30',
      regionId: 4,
      status: 'PENDING',
    });

    expect(report).toEqual({
      title: 'Relatório de estatísticas de ocorrências',
      sections: [
        {
          heading: 'Filtros aplicados',
          lines: [
            'Período: 01/11/2026 a 30/11/2026',
            'Região: Asa Norte',
            'Status: pendentes',
          ],
        },
        {
          heading: 'Resumo',
          lines: [
            'Total de ocorrências: 3',
            'Pendentes: 2',
            'Concluídas: 1',
            'Taxa de conclusão: 33,3%',
          ],
        },
        {heading: 'Por categoria', lines: ['Vias: 2', 'Iluminação: 1']},
        {
          heading: 'Por região',
          lines: [
            'Asa Norte: 2 (1 pendentes, 1 concluídas)',
            'Taguatinga: 1 (1 pendentes, 0 concluídas)',
          ],
        },
      ],
    });
  });

  it('describes the absence of filters', () => {
    const report = buildStatisticsReport(statistics, {});

    expect(report.sections[0]).toEqual({
      heading: 'Filtros aplicados',
      lines: [
        'Período: todo o período',
        'Região: todas',
        'Status: todos',
      ],
    });
  });

  it.each([
    {
      scenario: 'only a start date',
      query: {from: '2026-11-01', regionId: 9, status: 'CONCLUDED' as const},
      period: 'Período: a partir de 01/11/2026',
    },
    {
      scenario: 'only an end date',
      query: {to: '2026-11-30', regionId: 9, status: 'CONCLUDED' as const},
      period: 'Período: até 30/11/2026',
    },
  ])(
    'describes $scenario, an unknown region and the concluded status',
    ({query, period}) => {
      const report = buildStatisticsReport(statistics, query);

      expect(report.sections[0].lines).toEqual([
        period,
        'Região: #9',
        'Status: concluídas',
      ]);
    },
  );

  it('states explicitly that there are no results', () => {
    const report = buildStatisticsReport(empty, {status: 'PENDING'});

    expect(report.sections).toEqual([
      {
        heading: 'Filtros aplicados',
        lines: [
          'Período: todo o período',
          'Região: todas',
          'Status: pendentes',
        ],
      },
      {
        heading: 'Resultado',
        lines: ['Nenhuma ocorrência encontrada para os filtros aplicados.'],
      },
    ]);
  });
});

describe('StatisticsPdfService', () => {
  it('renders the statistics of the given filters as a PDF document', async () => {
    const occurrences = {getStatistics: vi.fn().mockResolvedValue(statistics)};
    const service = new StatisticsPdfService(
      occurrences as unknown as OccurrencesService,
    );
    const query = {from: '2026-11-01', to: '2026-11-30'};

    const pdf = await service.renderStatisticsPdf(query);

    expect(occurrences.getStatistics).toHaveBeenCalledExactlyOnceWith(query);
    expect(Buffer.isBuffer(pdf)).toBe(true);
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pdf.toString('latin1').trimEnd().endsWith('%%EOF')).toBe(true);
  });

  it('propagates invalid filter errors from the statistics query', async () => {
    const error = new BadRequestException(
      'A data inicial deve ser anterior ou igual à data final.',
    );
    const occurrences = {getStatistics: vi.fn().mockRejectedValue(error)};
    const service = new StatisticsPdfService(
      occurrences as unknown as OccurrencesService,
    );

    await expect(
      service.renderStatisticsPdf({from: '2026-12-01', to: '2026-11-01'}),
    ).rejects.toBe(error);
  });
});
