import mongoose from 'mongoose'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'
import { MongoMemoryServer } from 'mongodb-memory-server-core'

export async function connectDatabase({ uri, production } = {}) {
  let memoryServer
  if (!uri) {
    if (production) throw new Error('MONGODB_URI is required in production.')
    const dbPath = join(homedir(), '.campusnest-marketplace', 'data')
    await mkdir(dbPath, { recursive: true })
    memoryServer = await MongoMemoryServer.create({
      binary: { version: process.env.MONGOMS_VERSION || '7.0.14' },
      instance: { dbPath, storageEngine: 'wiredTiger' }
    })
    uri = memoryServer.getUri('campusnest')
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, autoIndex: true })
  return async function closeDatabase() {
    await mongoose.disconnect()
    await memoryServer?.stop()
  }
}
