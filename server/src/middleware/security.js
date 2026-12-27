import { rateLimit } from 'express-rate-limit'
import { AppError } from '../utils/errors.js'

export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 180,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many requests. Try again shortly.' }
})

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Try again in 15 minutes.' }
})

export function originGuard(req, res, next) {
  const origin = req.get('origin')
  if (!origin || ['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  const config = req.app.locals.config
  const ownOrigin = `${req.protocol}://${req.get('host')}`
  if (origin === ownOrigin || config.clientOrigins.includes(origin)) return next()
  return next(new AppError(403, 'This request origin is not allowed.', 'ORIGIN_DENIED'))
}
