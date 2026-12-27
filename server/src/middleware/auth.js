import jwt from 'jsonwebtoken'
import { User } from '../models/index.js'
import { AppError, asyncHandler } from '../utils/errors.js'

export const requireAuth = asyncHandler(async (req, res, next) => {
  const bearer = req.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]
  const token = bearer || req.cookies.accessToken
  if (!token) throw new AppError(401, 'Sign in to continue.', 'AUTH_REQUIRED')
  let claims
  try {
    claims = jwt.verify(token, req.app.locals.config.accessSecret, { issuer: 'campusnest' })
  } catch {
    throw new AppError(401, 'Your session expired. Sign in again.', 'SESSION_EXPIRED')
  }
  const user = await User.findById(claims.sub).select('name email role status isVerified')
  if (!user || user.status !== 'active') throw new AppError(401, 'This account is unavailable.', 'ACCOUNT_UNAVAILABLE')
  req.user = user
  next()
})

export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = req.cookies.accessToken
  if (!token) return next()
  try {
    const claims = jwt.verify(token, req.app.locals.config.accessSecret, { issuer: 'campusnest' })
    req.user = await User.findById(claims.sub).select('name email role status isVerified')
    if (req.user?.status !== 'active') req.user = null
  } catch {
    req.user = null
  }
  next()
})

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError(401, 'Sign in to continue.', 'AUTH_REQUIRED'))
    if (!roles.includes(req.user.role)) return next(new AppError(403, 'Your account cannot access this area.', 'ROLE_REQUIRED'))
    next()
  }
}
