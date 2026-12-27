import { randomUUID } from 'node:crypto'
import { Bed, Property, Room, Visit } from '../models/index.js'
import { toGeoPoint, serializeProperties } from '../services/propertyService.js'
import { AppError, asyncHandler } from '../utils/errors.js'

const slugify = value => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 75)

function propertyInput(data) {
  const { latitude, longitude, ...fields } = data
  return { ...fields, location: toGeoPoint(latitude, longitude) }
}

async function ownedProperty(propertyId, ownerId) {
  const property = await Property.findOne({ _id: propertyId, owner: ownerId, isActive: true })
  if (!property) throw new AppError(404, 'Property unavailable for this account.', 'PROPERTY_NOT_FOUND')
  return property
}

async function ownedRoom(roomId, ownerId) {
  const room = await Room.findById(roomId)
  if (!room) throw new AppError(404, 'Room unavailable.', 'ROOM_NOT_FOUND')
  await ownedProperty(room.property, ownerId)
  return room
}

export const listMine = asyncHandler(async (req, res) => {
  const properties = await Property.find({ owner: req.user._id, isActive: true }).sort({ updatedAt: -1 }).lean()
  res.json({ items: await serializeProperties(properties) })
})

export const createProperty = asyncHandler(async (req, res) => {
  const input = propertyInput(req.validated.body)
  const property = await Property.create({
    ...input,
    owner: req.user._id,
    slug: `${slugify(input.name)}-${randomUUID().slice(0, 8)}`,
    approvalStatus: 'pending',
    isVerified: false
  })
  res.status(201).json({ property: property.toObject() })
})

export const updateProperty = asyncHandler(async (req, res) => {
  const property = await ownedProperty(req.params.id, req.user._id)
  const input = propertyInput(req.validated.body)
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) property[key] = value
  }
  if (!property.location?.coordinates || property.location.coordinates.length !== 2) {
    throw new AppError(400, 'Add the property latitude and longitude before saving.', 'PROPERTY_LOCATION_REQUIRED')
  }
  if (req.validated.body.name) property.slug = `${slugify(req.validated.body.name)}-${randomUUID().slice(0, 8)}`
  property.approvalStatus = 'pending'
  property.rejectionReason = undefined
  await property.save()
  const [serialized] = await serializeProperties([property.toObject()])
  res.json({ property: serialized, message: 'Changes saved and sent for review.' })
})

export const archiveProperty = asyncHandler(async (req, res) => {
  const property = await ownedProperty(req.params.id, req.user._id)
  property.isActive = false
  await property.save()
  res.status(204).end()
})

export const createRoom = asyncHandler(async (req, res) => {
  const property = await ownedProperty(req.params.propertyId, req.user._id)
  const room = await Room.create({ ...req.validated.body, property: property._id })
  await Bed.insertMany(Array.from({ length: room.capacity }, (_, index) => ({
    room: room._id, label: `Bed ${index + 1}`, status: 'available'
  })))
  res.status(201).json({ room: room.toObject(), availableBeds: room.capacity })
})

export const updateRoom = asyncHandler(async (req, res) => {
  const room = await ownedRoom(req.params.roomId, req.user._id)
  const data = req.validated.body
  if (data.capacity != null && data.capacity !== room.capacity) {
    const beds = await Bed.find({ room: room._id }).sort({ label: 1 })
    const protectedBeds = beds.filter(bed => ['occupied', 'reserved'].includes(bed.status))
    if (data.capacity < protectedBeds.length) throw new AppError(409, 'Capacity cannot be lower than occupied and reserved beds.', 'BED_CAPACITY_CONFLICT')
    if (data.capacity < beds.length) {
      const removable = beds.filter(bed => ['available', 'maintenance'].includes(bed.status)).slice(0, beds.length - data.capacity)
      await Bed.deleteMany({ _id: { $in: removable.map(bed => bed._id) } })
    } else if (data.capacity > beds.length) {
      const labels = new Set(beds.map(bed => bed.label))
      const newBeds = []
      let number = 1
      while (beds.length + newBeds.length < data.capacity) {
        const label = `Bed ${number++}`
        if (!labels.has(label)) newBeds.push({ room: room._id, label, status: 'available' })
      }
      if (newBeds.length) await Bed.insertMany(newBeds)
    }
  }
  Object.assign(room, data)
  await room.save()
  res.json({ room: room.toObject() })
})

export const removeRoom = asyncHandler(async (req, res) => {
  const room = await ownedRoom(req.params.roomId, req.user._id)
  const occupied = await Bed.exists({ room: room._id, status: { $in: ['occupied', 'reserved'] } })
  if (occupied) throw new AppError(409, 'Clear reserved and occupied beds before removing this room.', 'ROOM_HAS_BEDS')
  await Bed.deleteMany({ room: room._id })
  await room.deleteOne()
  res.status(204).end()
})

export const listRoomBeds = asyncHandler(async (req, res) => {
  const room = await ownedRoom(req.params.roomId, req.user._id)
  const beds = await Bed.find({ room: room._id }).sort({ label: 1 }).lean()
  res.json({ items: beds.map(bed => ({ id: String(bed._id), label: bed.label, type: bed.type, status: bed.status, availableFrom: bed.availableFrom })) })
})

export const updateBed = asyncHandler(async (req, res) => {
  const bed = await Bed.findById(req.params.bedId)
  if (!bed) throw new AppError(404, 'Bed unavailable.', 'BED_NOT_FOUND')
  await ownedRoom(bed.room, req.user._id)
  const data = req.validated.body
  if (data.status === 'available') bed.tenant = null
  bed.status = data.status
  if (data.type) bed.type = data.type
  if (data.availableFrom !== undefined) bed.availableFrom = data.availableFrom ? new Date(`${data.availableFrom}T00:00:00.000Z`) : null
  await bed.save()
  res.json({ bed: { id: String(bed._id), label: bed.label, type: bed.type, status: bed.status, availableFrom: bed.availableFrom } })
})

export const ownerVisits = asyncHandler(async (req, res) => {
  const visits = await Visit.find({ owner: req.user._id }).sort({ desiredAt: 1 }).limit(100)
    .populate('tenant', 'name email phone').populate('property', 'name locality city slug').lean()
  res.json({ items: visits.map(visit => ({
    id: String(visit._id), status: visit.status, desiredAt: visit.desiredAt, note: visit.note,
    ownerNote: visit.ownerNote, createdAt: visit.createdAt,
    tenant: visit.tenant && { id: String(visit.tenant._id), name: visit.tenant.name, email: visit.tenant.email, phone: visit.tenant.phone },
    property: visit.property && { id: String(visit.property._id), name: visit.property.name, locality: visit.property.locality, city: visit.property.city, slug: visit.property.slug }
  })) })
})
