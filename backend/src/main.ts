import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { config as chargerEnv } from 'dotenv';
import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { ProblemFilter } from './common/problem.filter';
import { config } from './config';

// Un fichier .env à la racine du service prime sur l'environnement du shell.
const fichEnvironnement = join(process.cwd(), '.env');
if (existsSync(fichEnvironnement)) chargerEnv({ path: fichEnvironnement, override: true });

type Seau = { n: number; reset: number };

function limiteur(max: number, fenetreMs: number) {
  const seaux = new Map<string, Seau>();
  return (req: Request, res: Response, next: NextFunction) => {
    if (process.env.RATE_LIMIT === 'off') return next();
    const cle = req.ip ?? 'inconnu';
    const t = Date.now();
    const s = seaux.get(cle);
    if (!s || t > s.reset) {
      seaux.set(cle, { n: 1, reset: t + fenetreMs });
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', String(max - 1));
      return next();
    }
    s.n += 1;
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - s.n)));
    if (s.n > max) {
      const reste = Math.ceil((s.reset - t) / 1000);
      res.setHeader('Retry-After', String(reste));
      return res.status(429).type('application/problem+json').send({
        type: 'https://api.motema.cd/problemes/rate-limited',
        title: 'Débit dépassé',
        status: 429,
        code: 'RATE_LIMITED',
        detail: `Trop de requêtes depuis cette adresse ; réessayez dans ${reste} s.`,
      });
    }
    next();
  };
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const serveur = app.getHttpAdapter().getInstance();

  serveur.set('trust proxy', 1);
  // Le paquet arrive en binaire, jusqu'à 2 Go ; le JSON garde la limite usuelle.
  serveur.use('/v1/storage', express.raw({ type: '*/*', limit: '2gb' }));
  // Une vidéo de présentation peut peser plus lourd qu’un visuel : limite dédiée.
  serveur.use('/v1/dev/videos', express.json({ limit: '30mb' }));
  serveur.use(express.json({ limit: '2mb' }));
  // Logos, captures et bannières de démonstration. Chemin public, en lecture seule.
  serveur.use('/v1/docs', (req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  }, express.static(join(process.cwd(), 'assets-public', 'swagger')));
  serveur.use('/v1/assets', (req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  }, express.static(join(process.cwd(), 'assets-public'), { maxAge: '7d' }));

  serveur.use('/v1/auth/otp', limiteur(30, 60_000));
  serveur.use('/v1', limiteur(600, 60_000));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Request-Id', randomUUID());
    // Le client Flutter web (CanvasKit) sert l'application avec COEP : sans cet
    // en-tête, le navigateur bloque les appels à l'API.
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  });
  app.useGlobalFilters(new ProblemFilter());
  app.setGlobalPrefix('v1');
  app.enableCors({ origin: true });

  await app.listen(config.port);
  console.log(`API Motema — http://localhost:${config.port}/v1 (${config.env})`);
}

bootstrap();
