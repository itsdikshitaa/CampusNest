import { connectDatabase } from './config/database.js'
import { config } from './config/env.js'
import { createApp } from './app.js'
import { User } from './models/index.js'
import { seedMarketplace } from './seed.js'
import bcrypt from 'bcryptjs'

const closeDatabase = await connectDatabase({ uri: config.mongoUri, production: config.production })

async function ensureAdmin() {
  if (!config.adminEmail || !config.adminPassword) return
  const existing = await User.findOne({ email: config.adminEmail })
  if (!existing) {
    await User.create({ name: 'CampusNest Admin', email: config.adminEmail, role: 'admin', isVerified: true, passwordHash: await bcrypt.hash(config.adminPassword, 12) })
    console.log('Configured admin account is ready.')
  }
}

try {
  await ensureAdmin()
  if (config.seedDemo) await seedMarketplace()
} catch (error) {
  await closeDatabase()
  throw error
}

const app = createApp()
const server = app.listen(config.port, '0.0.0.0', () => {
  console.log(`CampusNest API listening on port ${config.port}`)
})

let closing = false
async function shutdown() {
  if (closing) return
  closing = true
  await new Promise(resolve => server.close(resolve))
  await closeDatabase()
}
process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
