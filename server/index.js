import express from 'express'
import { connectDatabase } from './database.js'
import { seedRooms } from './seed.js'
import { createApp } from './app.js'

const onRender = process.env.RENDER === 'true'
if (onRender && !process.env.MONGODB_URI) {
  throw new Error('Set MONGODB_URI in Render to the Atlas connection string for CampusNest.')
}

const connection = await connectDatabase({ uri: process.env.MONGODB_URI })
const app = createApp(connection.db)
let vite
try {
  if (process.env.SEED_DEMO !== 'false') await seedRooms(connection.db)
  if (process.argv.includes('--dev')) {
    const { createServer } = await import('vite')
    vite = await createServer({ server: { middlewareMode: true, hmr: false } })
    app.use(vite.middlewares)
  } else {
    app.use(express.static('dist'))
  }
} catch (error) {
  await connection.close()
  throw error
}

const port = Number(process.env.PORT || 3000)
const host = onRender ? '0.0.0.0' : '127.0.0.1'

const server = app.listen(port, host, error => {
  if (error) {
    console.error(error.message)
    process.exitCode = 1
    return shutdown()
  }
  console.log('CampusNest running on ' + host + ':' + port)
})

async function shutdown() {
  server.close()
  await vite?.close()
  await connection.close()
}

process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
