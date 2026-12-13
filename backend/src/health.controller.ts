import { Controller, Get } from '@nestjs/common';
import { pool } from './db/pool';

@Controller()
export class HealthController {
  @Get('health')
  async health() {
    let base = 'ok';
    try {
      await pool.query('select 1');
    } catch {
      base = 'indisponible';
    }
    return { statut: base === 'ok' ? 'ok' : 'degrade', version: '1.0.0', base, horodatage: new Date().toISOString() };
  }
}
