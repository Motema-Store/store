import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { ApiError } from './errors';

@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly log = new Logger('ProblemFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const reqId = (res.getHeader('X-Request-Id') as string) || undefined;

    if (exception instanceof ApiError) {
      for (const [k, v] of Object.entries(exception.headers ?? {})) res.setHeader(k, v);
      return res
        .status(exception.status)
        .type('application/problem+json')
        .send({
          type: `https://api.motema.cd/problemes/${exception.code.toLowerCase().replace(/_/g, '-')}`,
          title: exception.title,
          status: exception.status,
          code: exception.code,
          detail: exception.detail,
          requestId: reqId,
          ...(exception.fields ? { fields: exception.fields } : {}),
        });
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body: any = exception.getResponse();
      return res
        .status(status)
        .type('application/problem+json')
        .send({
          type: 'https://api.motema.cd/problemes/http',
          title: typeof body === 'string' ? body : body?.message ?? 'Erreur',
          status,
          code: status === 404 ? 'NOT_FOUND' : status === 400 ? 'VALIDATION_FAILED' : 'INTERNAL',
          requestId: reqId,
        });
    }

    this.log.error(exception instanceof Error ? exception.stack : String(exception));
    return res
      .status(500)
      .type('application/problem+json')
      .send({
        type: 'https://api.motema.cd/problemes/internal',
        title: 'Erreur interne',
        status: 500,
        code: 'INTERNAL',
        requestId: reqId,
      });
  }
}
