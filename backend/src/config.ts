export const config = {
  env: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3210),
  databaseUrl:
    process.env.DATABASE_URL ?? 'postgres://postgres@127.0.0.1:5432/motema_store',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-jwt-secret-a-changer',
  otpSecret: process.env.OTP_SECRET ?? 'dev-otp-secret-a-changer',
  accessTtl: 15 * 60,          // 15 minutes, comme le contrat
  refreshTtl: 30 * 24 * 3600,  // 30 jours
  otp: {
    longueur: 6,
    duree: 5 * 60,             // cinq minutes
    essais: 5,
    renvoiApres: 60,           // soixante secondes
    plafondJour: 10,           // dix envois par numéro et par jour
  },
} as const;

export const enProduction = config.env === 'production';
