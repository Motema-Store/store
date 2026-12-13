import { z } from 'zod';
import { validation } from './errors';

export function parse<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  const fields: Record<string, string> = {};
  for (const issue of r.error.issues) {
    fields[issue.path.join('.') || '_'] = issue.message;
  }
  throw validation(fields);
}
