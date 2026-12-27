import { createHash, randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'

export const hashToken = token => createHash('sha256').update(token).digest('hex')

export function signAccess(user, config) {
  return jwt.sign({ role: user.role }, config.accessSecret, {
    subject: String(user._id), issuer: 'campusnest', expiresIn: config.accessTtl
  })
}

export function signRefresh(user, config) {
  return jwt.sign({ jti: randomUUID() }, config.refreshSecret, {
    subject: String(user._id), issuer: 'campusnest', expiresIn: `${config.refreshTokenDays}d`
  })
}

export function setSessionCookies(res, accessToken, refreshToken, config) {
  const common = { httpOnly: true, secure: config.production, sameSite: config.cookieSameSite }
  res.cookie('accessToken', accessToken, { ...common, path: '/', maxAge: config.accessTokenMs })
  res.cookie('refreshToken', refreshToken, {
    ...common, path: '/api/auth', maxAge: config.refreshTokenDays * 86400000
  })
}

export function clearSessionCookies(res, config) {
  const common = { httpOnly: true, secure: config.production, sameSite: config.cookieSameSite }
  res.clearCookie('accessToken', { ...common, path: '/' })
  res.clearCookie('refreshToken', { ...common, path: '/api/auth' })
}
