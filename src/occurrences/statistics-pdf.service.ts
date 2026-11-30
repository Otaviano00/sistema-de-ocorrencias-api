import {Injectable} from '@nestjs/common';
import PDFDocument from 'pdfkit';
import {OccurrenceStatisticsQueryDto} from './dto/occurrence-statistics-query.dto.js';
import {OccurrencesService} from './occurrences.service.js';

type OccurrenceStatistics = Awaited<
  ReturnType<OccurrencesService['getStatistics']>
>;

/** Printable content of the statistics report. */
export type StatisticsReport = {
  title: string;
  sections: {heading: string; lines: string[]}[];
};

const STATUS_LABELS = {PENDING: 'pendentes', CONCLUDED: 'concluídas'};

function formatDate(date: string) {
  const [year, month, day] = date.split('-');
  return `${day}/${month}/${year}`;
}

function describePeriod({from, to}: OccurrenceStatisticsQueryDto) {
  if (from && to) return `Período: ${formatDate(from)} a ${formatDate(to)}`;
  if (from) return `Período: a partir de ${formatDate(from)}`;
  if (to) return `Período: até ${formatDate(to)}`;
  return 'Período: todo o período';
}

function describeRegion(
  statistics: OccurrenceStatistics,
  {regionId}: OccurrenceStatisticsQueryDto,
) {
  if (!regionId) return 'Região: todas';
  const region = statistics.regions.find(({id}) => id === regionId);
  return `Região: ${region ? region.name : `#${regionId}`}`;
}

/**
 * Builds the printable content of the statistics report.
 *
 * @param statistics Result of {@link OccurrencesService.getStatistics}.
 * @param query Filters used to compute `statistics`.
 * @returns Report title and ordered sections.
 *
 * **Output assertion (postcondition):**
 * - The first section always lists the applied filters.
 * - With results, it is followed by the summary, categories and regions;
 *   without results, by an explicit "no results" section.
 */
export function buildStatisticsReport(
  statistics: OccurrenceStatistics,
  query: OccurrenceStatisticsQueryDto,
): StatisticsReport {
  const filters = {
    heading: 'Filtros aplicados',
    lines: [
      describePeriod(query),
      describeRegion(statistics, query),
      `Status: ${query.status ? STATUS_LABELS[query.status] : 'todos'}`,
    ],
  };
  const title = 'Relatório de estatísticas de ocorrências';
  const {summary} = statistics;

  if (summary.total === 0) {
    return {
      title,
      sections: [
        filters,
        {
          heading: 'Resultado',
          lines: ['Nenhuma ocorrência encontrada para os filtros aplicados.'],
        },
      ],
    };
  }

  const rate = summary.completionRate.toLocaleString('pt-BR', {
    maximumFractionDigits: 1,
  });
  return {
    title,
    sections: [
      filters,
      {
        heading: 'Resumo',
        lines: [
          `Total de ocorrências: ${summary.total}`,
          `Pendentes: ${summary.pending}`,
          `Concluídas: ${summary.concluded}`,
          `Taxa de conclusão: ${rate}%`,
        ],
      },
      {
        heading: 'Por categoria',
        lines: statistics.categories.map(
          ({name, total}) => `${name}: ${total}`,
        ),
      },
      {
        heading: 'Por região',
        lines: statistics.regions.map(
          ({name, total, pending, concluded}) =>
            `${name}: ${total} (${pending} pendentes, ${concluded} concluídas)`,
        ),
      },
    ],
  };
}

/**
 * Renders occurrence statistics as a PDF document.
 *
 * **Structural invariant:**
 * - `this.occurrences` references a valid {@link OccurrencesService}.
 */
@Injectable()
export class StatisticsPdfService {
  constructor(private readonly occurrences: OccurrencesService) {}

  /**
   * Renders the statistics matching `query` as a PDF.
   *
   * @param query Statistics filters.
   * @returns Promise resolving to the complete PDF bytes.
   * @throws {BadRequestException} Propagated when the filters are invalid.
   *
   * **Output assertion (postcondition):**
   * - The buffer is a complete PDF (`%PDF-` ... `%%EOF`) with the report
   *   built by {@link buildStatisticsReport}.
   */
  async renderStatisticsPdf(
    query: OccurrenceStatisticsQueryDto,
  ): Promise<Buffer> {
    const statistics = await this.occurrences.getStatistics(query);
    const report = buildStatisticsReport(statistics, query);
    const document = new PDFDocument({size: 'A4', margin: 50});
    const chunks: Buffer[] = [];
    const finished = new Promise<Buffer>((resolve, reject) => {
      document.on('data', (chunk: Buffer) => chunks.push(chunk));
      document.on('end', () => resolve(Buffer.concat(chunks)));
      document.on('error', reject);
    });

    document.font('Helvetica-Bold').fontSize(18).text(report.title);
    for (const section of report.sections) {
      document.moveDown().font('Helvetica-Bold').fontSize(13);
      document.text(section.heading);
      document.font('Helvetica').fontSize(11);
      for (const line of section.lines) document.text(line);
    }
    document.end();
    return finished;
  }
}
