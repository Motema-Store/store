import { NextResponse } from 'next/server';
import { API, COOKIE } from '@/lib/api';

export async function POST(req: Request) {
  const { email, motDePasse } = await req.json().catch(() => ({}));
  // Le cookie n'est marqué Secure que si la page est réellement servie en
  // HTTPS : en HTTP, le navigateur rejette un cookie Secure et la session ne
  // s'ouvre jamais. À rebasculer en Secure dès qu'un certificat existe.
  const https = (req.headers.get('x-forwarded-proto') ?? '').includes('https')
    || new URL(req.url).protocol === 'https:';
  const r = await fetch(`${API}/console/sessions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, motDePasse }),
  });
  const texte = await r.text();
  if (!r.ok) {
    return new NextResponse(texte, {
      status: r.status,
      headers: { 'content-type': r.headers.get('content-type') ?? 'application/json' },
    });
  }
  const data = JSON.parse(texte);
  const reponse = NextResponse.json({ compte: data.compte, expiresIn: data.expiresIn });
  reponse.cookies.set(COOKIE, data.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: https,
    path: '/',
    maxAge: 8 * 3600,
  });
  return reponse;
}

export async function DELETE() {
  const reponse = NextResponse.json({ deconnecte: true });
  reponse.cookies.set(COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  return reponse;
}
