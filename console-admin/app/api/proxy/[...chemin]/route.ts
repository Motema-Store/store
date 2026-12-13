import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API, COOKIE } from '@/lib/api';

async function transmettre(req: Request, contexte: { params: Promise<{ chemin: string[] }> }) {
  const { chemin } = await contexte.params;
  const jeton = (await cookies()).get(COOKIE)?.value;
  const url = new URL(req.url);
  const cible = `${API}/${chemin.join('/')}${url.search}`;
  const corps = ['GET', 'HEAD'].includes(req.method) ? undefined : await req.text();

  const r = await fetch(cible, {
    method: req.method,
    headers: {
      ...(corps ? { 'content-type': req.headers.get('content-type') ?? 'application/json' } : {}),
      ...(jeton ? { authorization: `Bearer ${jeton}` } : {}),
    },
    body: corps,
  });
  // Un statut sans corps (204, 304) ne supporte pas de corps : Next lève sinon.
  if (r.status === 204 || r.status === 205 || r.status === 304) {
    return new NextResponse(null, { status: r.status });
  }
  const texte = await r.text();
  return new NextResponse(texte, {
    status: r.status,
    headers: { 'content-type': r.headers.get('content-type') ?? 'application/json' },
  });
}

export const GET = transmettre;
export const POST = transmettre;
export const PATCH = transmettre;
export const PUT = transmettre;
export const DELETE = transmettre;
