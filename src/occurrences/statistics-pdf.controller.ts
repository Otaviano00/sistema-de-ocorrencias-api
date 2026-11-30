import {Controller, Get, Query, StreamableFile} from '@nestjs/common';
import {ApiOperation, ApiTags} from '@nestjs/swagger';
import {OccurrenceStatisticsQueryDto} from './dto/occurrence-statistics-query.dto.js';
import {StatisticsPdfService} from './statistics-pdf.service.js';

/**
 * REST controller that exports occurrence statistics as PDF
 * (`GET /occurrences/statistics/pdf`).
 *
 * **Structural invariant:**
 * - `this.statisticsPdf` references a valid {@link StatisticsPdfService}.
 */
@ApiTags('ocorrências')
@Controller('occurrences/statistics/pdf')
export class StatisticsPdfController {
  constructor(private readonly statisticsPdf: StatisticsPdfService) {}

  /**
   * Downloads the statistics matching the filters as a PDF attachment.
   *
   * @param query Same filters accepted by `GET /occurrences/statistics`.
   * @returns The PDF bytes as `estatisticas.pdf`.
   * @throws {BadRequestException} When the filters are invalid.
   *
   * **Input assertion (precondition):**
   * - Public HTTP request; `query` validated by the global `ValidationPipe`.
   *
   * **Output assertion (postcondition):**
   * - Responds with `application/pdf` and an attachment disposition.
   */
  @Get()
  @ApiOperation({summary: 'Exportar estatísticas das ocorrências em PDF'})
  async export(@Query() query: OccurrenceStatisticsQueryDto) {
    const pdf = await this.statisticsPdf.renderStatisticsPdf(query);
    return new StreamableFile(pdf, {
      type: 'application/pdf',
      disposition: 'attachment; filename="estatisticas.pdf"',
    });
  }
}
