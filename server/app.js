import express from 'express'
import cookieParser from 'cookie-parser'
import { createHash, randomBytes } from 'node:crypto'
import { ObjectId } from 'mongodb'
import { z } from 'zod'

const label = z.string().trim().min(2).max(70)
const version = z.number().int().positive()
const roomSchema = z.strictObject({
  name: label,
  area: label,
  city: label.optional(),
  college: label,
  distance: z.number().min(0).max(100),
  location: z.strictObject({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180)
  }).nullish(),
  rent: z.number().int().min(1).max(1000000),
  deposit: z.number().int().min(0).max(10000000),
  available: z.number().int().min(0).max(500),
  gender: z.enum(['Girls', 'Boys', 'Co-ed']),
  sharing: z.enum(['Single', 'Double', 'Triple']),
  meals: z.boolean(),
  email: z.string().trim().max(254).email(),
  description: z.string().trim().max(500),
  photo: z.string().max(700000).regex(/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/).optional()
})

function identifyBrowser(req, res, next) {
  let token = req.cookies.campusnest
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    token = randomBytes(32).toString('hex')
    res.cookie('campusnest', token, {
      httpOnly: true, sameSite: 'strict', secure: req.secure || process.env.RENDER === 'true', maxAge: 90 * 86400000
    })
  }
  req.owner = createHash('sha256').update(token).digest('hex')
  res.set('Cache-Control', 'no-store')
  next()
}

function publicRoom({ owner, photo, ...room }, viewer) {
  const image = room.demoImage ? '/images/room-' + room.demoImage + '.webp'
    : room.sample ? '/images/room-' + room.sample + '.webp' : '/images/room-10.webp'
  const photoUrl = '/api/rooms/' + room._id + '/photo?v=' + room.version
  return { ...room, mine: owner === viewer, image: room.hasPhoto ? photoUrl : image }
}

export function createApp(db) {
  const app = express()
  const rooms = db.collection('rooms')
  app.use('/api', express.json({ limit: '750kb' }), cookieParser(), identifyBrowser)

  app.param('id', (req, res, next, id) => {
    if (!ObjectId.isValid(id)) return res.status(400).json({ error: 'Invalid listing ID.' })
    req.roomId = new ObjectId(id)
    next()
  })

  app.get('/api/rooms', async (req, res) => {
    const entries = await rooms.find({}, { projection: { photo: 0 } })
      .sort({ sample: 1, updatedAt: -1 }).toArray()
    res.json(entries.map(room => publicRoom(room, req.owner)))
  })

  app.get('/api/rooms/:id/photo', async (req, res) => {
    const room = await rooms.findOne({ _id: req.roomId }, { projection: { photo: 1 } })
    if (!room?.photo) return res.status(404).json({ error: 'Photo unavailable.' })
    res.set('X-Content-Type-Options', 'nosniff').type('jpeg')
      .send(Buffer.from(room.photo.split(',')[1], 'base64'))
  })

  app.post('/api/rooms', async (req, res) => {
    const fields = roomSchema.parse(req.body)
    const room = {
      ...fields, owner: req.owner, hasPhoto: Boolean(fields.photo), updatedAt: new Date(), version: 1
    }
    const { insertedId } = await rooms.insertOne(room)
    res.status(201).json(publicRoom({ ...room, _id: insertedId }, req.owner))
  })

  // Match ownership and version in the write itself to prevent stale tabs overwriting changes.
  app.put('/api/rooms/:id', async (req, res) => {
    const { version: expected, ...fields } = roomSchema.extend({ version }).parse(req.body)
    if (fields.photo) fields.hasPhoto = true
    const updated = await rooms.findOneAndUpdate(
      { _id: req.roomId, owner: req.owner, version: expected },
      { $set: { ...fields, updatedAt: new Date() }, $inc: { version: 1 } },
      { returnDocument: 'after', projection: { photo: 0 } }
    )
    if (!updated) return writeFailure(rooms, req, res)
    res.json(publicRoom(updated, req.owner))
  })

  app.delete('/api/rooms/:id', async (req, res) => {
    const { version: expected } = z.strictObject({ version }).parse(req.body)
    const result = await rooms.deleteOne({ _id: req.roomId, owner: req.owner, version: expected })
    if (!result.deletedCount) return writeFailure(rooms, req, res)
    res.status(204).end()
  })

  app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route.' }))
  app.use((error, req, res, next) => {
    if (error instanceof z.ZodError) {
      const issue = error.issues[0]
      return res.status(400).json({ error: 'Check ' + (issue.path[0] || 'listing fields') + '. ' + issue.message })
    }
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Choose a smaller photo.' })
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' })
    console.error('API request failed', req.method, req.path, error.code || error.name)
    res.status(500).json({ error: 'Database request failed. Please try again.' })
  })
  return app
}

async function writeFailure(rooms, req, res) {
  const owned = await rooms.findOne({ _id: req.roomId, owner: req.owner }, { projection: { _id: 1 } })
  if (!owned) return res.status(404).json({ error: 'Listing unavailable for editing in this browser.' })
  res.status(409).json({ error: 'This listing changed. Refresh the page and try again.' })
}
