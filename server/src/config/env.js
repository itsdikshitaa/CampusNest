import 'dotenv/config'
import { z } from 'zod'

const boolean = z.enum(['true', 'false']).optional()
const environment = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MONGODB_URI: z.string().min(1).optional(),
  CLIENT_ORIGIN: z.string().default('http://127.0.0.1:5173'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  JWT_ACCESS_SECRET: z.string().min(32).optional(),
  JWT_REFRESH_SECRET: z.string().min(32).optional(),
  ACCESS_TOKEN_TTL: z.string().regex(/^\d+[smhd]$/).default('15m'),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().min(1).max(90).default(30),
  SEED_DEMO: boolean.default('true'),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().min(12).optional()
}).parse(process.env)

if (environment.NODE_ENV === 'production') {
  if (!environment.MONGODB_URI) throw new Error('MONGODB_URI is required in production.')
  if (!environment.JWT_ACCESS_SECRET || !environment.JWT_REFRESH_SECRET) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET are required in production.')
  }
  if (environment.JWT_ACCESS_SECRET === environment.JWT_REFRESH_SECRET) {
    throw new Error('Use separate access and refresh JWT secrets.')
  }
}

export const config = {
  nodeEnv: environment.NODE_ENV,
  production: environment.NODE_ENV === 'production',
  port: environment.PORT,
  mongoUri: environment.MONGODB_URI,
  clientOrigins: environment.CLIENT_ORIGIN.split(',').map(origin => origin.trim()).filter(Boolean),
  cookieSameSite: environment.COOKIE_SAME_SITE,
  accessSecret: environment.JWT_ACCESS_SECRET || 'campusnest-local-access-secret-change-before-deployment-2026',
  refreshSecret: environment.JWT_REFRESH_SECRET || 'campusnest-local-refresh-secret-change-before-deployment-2026',
  accessTtl: environment.ACCESS_TOKEN_TTL,
  accessTokenMs: Number(environment.ACCESS_TOKEN_TTL.slice(0, -1)) * ({ s: 1000, m: 60000, h: 3600000, d: 86400000 }[environment.ACCESS_TOKEN_TTL.slice(-1)]),
  refreshTokenDays: environment.REFRESH_TOKEN_DAYS,
  seedDemo: environment.SEED_DEMO !== 'false',
  adminEmail: environment.ADMIN_EMAIL?.trim().toLowerCase(),
  adminPassword: environment.ADMIN_PASSWORD
}
