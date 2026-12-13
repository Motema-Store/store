import { createHmac, timingSafeEqual } from 'node:crypto';
import { Body, Controller, Headers, HttpCode, Post } from '@nestjs/common';
import { query } from '../db/pool';
import { ApiError } from '../common/errors';
import { PublicationService } from '../publication/publication.service';

const SECRET = process.env.INTERNAL_SECRET ?? 'dev-internal-secret-a-changer';

function verifier(horodatage: string | undefined, signature: string | undefined, corps: string) {
  if (!horodatage || !signature) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Signature interne absente');
  }
  const attendu = createHmac('sha256', SECRET).update(`${horodatage}.${corps}`).digest('hex');
  const a = Buffer.from(attendu);
  const b = Buffer.from(signature);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Signature interne invalide');
  }
}

@Controller('internal')
export class InternalController {
  constructor(private readonly publication: PublicationService) {}

  @Post('scan-callback')
  @HttpCode(204)
  async scan(
    @Headers('x-motema-timestamp') ts: string,
    @Headers('x-motema-signature') sig: string,
    @Body() body: any,
  ) {
    verifier(ts, sig, JSON.stringify(body));
    const { soumissionId, controle, verdict, details, rapportUrl } = body ?? {};
    if (!soumissionId || !controle || !verdict) {
      throw new ApiError(422, 'VALIDATION_FAILED', 'Retour incomplet');
    }
    await query(
      `insert into controle (soumission_id, type, verdict, details, rapport_url)
       values ($1,$2,$3,$4,$5)`,
      [soumissionId, controle, verdict, JSON.stringify(details ?? {}), rapportUrl ?? null],
    );
    await query(`update soumission set statut = 'EN_TEST' where id = $1 and statut in ('VERIFICATION','EN_ATTENTE')`,
      [soumissionId]);
  }

  @Post('publish')
  @HttpCode(200)
  async publish(
    @Headers('x-motema-timestamp') ts: string,
    @Headers('x-motema-signature') sig: string,
    @Body() body: any,
  ) {
    verifier(ts, sig, JSON.stringify(body));
    if (!body?.soumissionId) throw new ApiError(422, 'VALIDATION_FAILED', 'soumissionId requis');
    return this.publication.publier(body.soumissionId, { id: 'systeme', nom: 'Service de publication' });
  }

  @Post('reindex')
  @HttpCode(202)
  reindex(
    @Headers('x-motema-timestamp') ts: string,
    @Headers('x-motema-signature') sig: string,
    @Body() body: any,
  ) {
    verifier(ts, sig, JSON.stringify(body));
    return { planifie: true, portee: body?.portee ?? 'TOUT' };
  }
}
