import express from 'express'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { config } from './config/env.js'
import { authLimiter, apiLimiter, originGuard } from './middleware/security.js'
import authRoutes from './routes/authRoutes.js'
import propertyRoutes from './routes/propertyRoutes.js'
import ownerRoutes from './routes/ownerRoutes.js'
import workflowRoutes from './routes/workflowRoutes.js'
import adminRoutes from './routes/adminRoutes.js'

const staticDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '../..', 'client', 'dist')
const indexFile = resolve(staticDirectory, 'index.html')

export function createApp() {
  const app = express()
  app.locals.config = config
  app.disable('x-powered-by')
  if (process.env.RENDER === 'true') app.set('trust proxy', 1)
  app.use(helmet({
    contentSecurityPolicy: config.production ? { directives: { imgSrc: ["'self'", 'data:', 'https:'] } } : false,
    crossOriginEmbedderPolicy: false
  }))
  app.use((req, res, next) => {
    const origin = req.get('origin')
    if (origin && config.clientOrigins.includes(origin)) {
      res.set('Access-Control-Allow-Origin', origin)
      res.set('Access-Control-Allow-Credentials', 'true')
      res.set('Vary', 'Origin')
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      res.set('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS')
    }
    if (req.method === 'OPTIONS') return res.status(204).end()
    next()
  })
  app.use(cookieParser())
  app.use(express.json({ limit: '1mb', strict: true }))
  app.use('/api', apiLimiter, originGuard)

  app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'campusnest-api' }))
  app.use('/api/auth', authLimiter, authRoutes)
  app.use('/api/properties', propertyRoutes)
  app.use('/api/owner', ownerRoutes)
  app.use('/api', workflowRoutes)
  app.use('/api/admin', adminRoutes)
  app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }))

  app.use(express.static(staticDirectory, { maxAge: config.production ? '1d' : 0, index: false }))
  app.get(/.*/, (req, res, next) => {
    if (!req.accepts('html')) return next()
    res.sendFile(indexFile, error => { if (error) next(error) })
  })
  app.use((req, res) => res.status(404).json({ error: 'Page not found.' }))
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    if (error?.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' })
    if (error?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body must be valid JSON.' })
    if (error?.code === 11000) return res.status(409).json({ error: 'That value is already in use.' })
    if (error?.name === 'CastError') return res.status(400).json({ error: 'Record ID is invalid.' })
    if (error?.name === 'ValidationError') {
      const first = Object.values(error.errors)[0]
      return res.status(400).json({ error: first?.message || 'Check the submitted fields.' })
    }
    const status = error.status || 500
    if (status >= 500) console.error('API request failed', req.method, req.path, error.code || error.name)
    res.status(status).json({ error: status >= 500 ? 'The request could not be completed.' : error.message, code: error.code })
  })
  return app
}
