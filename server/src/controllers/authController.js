import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { timingSafeEqual } from 'node:crypto'
import { User } from '../models/index.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { clearSessionCookies, hashToken, setSessionCookies, signAccess, signRefresh } from '../services/tokens.js'

function publicUser(user) {
  return {
    id: String(user._id), name: user.name, email: user.email, role: user.role,
    phone: user.phone || '', isVerified: Boolean(user.isVerified), createdAt: user.createdAt
  }
}

async function issueSession(user, req, res) {
  const config = req.app.locals.config
  const accessToken = signAccess(user, config)
  const refreshToken = signRefresh(user, config)
  user.refreshTokenHash = hashToken(refreshToken)
  user.refreshTokenExpiresAt = new Date(Date.now() + config.refreshTokenDays * 86400000)
  await user.save()
  setSessionCookies(res, accessToken, refreshToken, config)
  res.set('Cache-Control', 'no-store')
  return res.json({ user: publicUser(user) })
}

export const register = asyncHandler(async (req, res) => {
  const data = req.validated.body
  const exists = await User.exists({ email: data.email })
  if (exists) throw new AppError(409, 'An account already uses that email.', 'EMAIL_IN_USE')
  const user = await User.create({
    name: data.name,
    email: data.email,
    phone: data.phone,
    role: data.role,
    passwordHash: await bcrypt.hash(data.password, 12)
  })
  res.status(201)
  return issueSession(user, req, res)
})

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body
  const user = await User.findOne({ email }).select('+passwordHash +refreshTokenHash +refreshTokenExpiresAt')
  const matches = user && await bcrypt.compare(password, user.passwordHash)
  if (!matches) throw new AppError(401, 'Email or password is incorrect.', 'INVALID_CREDENTIALS')
  if (user.status !== 'active') throw new AppError(403, 'This account has been suspended.', 'ACCOUNT_SUSPENDED')
  return issueSession(user, req, res)
})

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken
  if (!token) throw new AppError(401, 'Sign in again to continue.', 'REFRESH_REQUIRED')
  let claims
  try {
    claims = jwt.verify(token, req.app.locals.config.refreshSecret, { issuer: 'campusnest' })
  } catch {
    clearSessionCookies(res, req.app.locals.config)
    throw new AppError(401, 'Your session expired. Sign in again.', 'REFRESH_EXPIRED')
  }
  const user = await User.findById(claims.sub).select('+refreshTokenHash +refreshTokenExpiresAt')
  const candidate = Buffer.from(hashToken(token))
  const stored = Buffer.from(user?.refreshTokenHash || '')
  const valid = user && stored.length === candidate.length && timingSafeEqual(stored, candidate)
    && user.refreshTokenExpiresAt > new Date() && user.status === 'active'
  if (!valid) {
    clearSessionCookies(res, req.app.locals.config)
    throw new AppError(401, 'This session is no longer valid. Sign in again.', 'REFRESH_REVOKED')
  }
  return issueSession(user, req, res)
})

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken
  if (token) {
    try {
      const claims = jwt.verify(token, req.app.locals.config.refreshSecret, { issuer: 'campusnest' })
      const user = await User.findById(claims.sub).select('+refreshTokenHash')
      if (user?.refreshTokenHash === hashToken(token)) {
        user.refreshTokenHash = undefined
        user.refreshTokenExpiresAt = undefined
        await user.save()
      }
    } catch {
      // Expired or revoked refresh cookies still get cleared below.
    }
  }
  clearSessionCookies(res, req.app.locals.config)
  res.status(204).end()
})

export const me = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'no-store')
  res.json({ user: publicUser(req.user) })
})
