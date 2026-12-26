import { mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { MongoClient } from 'mongodb'

export async function connectDatabase({ uri, temporary = false, dataPath } = {}) {
  let local
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server-core')
    const instance = { storageEngine: 'wiredTiger' }
    if (!temporary) {
      instance.dbPath = dataPath || join(homedir(), '.campusnest', 'data')
      await mkdir(instance.dbPath, { recursive: true })
    }
    local = await MongoMemoryServer.create({ instance })
    uri = local.getUri('campusnest')
  }

  // A local mongod can be terminated immediately after the API acknowledges a write.
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
    writeConcern: { journal: true }
  })
  async function close() {
    await client.close()
    await local?.stop({ doCleanup: temporary })
  }

  try {
    await client.connect()
    const db = client.db()
    await db.command({ ping: 1 })
    return { db, close }
  } catch (error) {
    await close()
    throw error
  }
}
