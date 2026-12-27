import { Bed, Property, Review, Room, User } from '../models/index.js'

export function toGeoPoint(latitude, longitude) {
  if (latitude == null || longitude == null) return undefined
  return { type: 'Point', coordinates: [longitude, latitude] }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export async function serializeProperties(properties, roomFilter = {}) {
  if (!properties.length) return []
  const ids = properties.map(property => property._id)
  const rooms = await Room.find({ property: { $in: ids }, isActive: true, ...roomFilter }).lean()
  const roomIds = rooms.map(room => room._id)
  const now = new Date()
  const [bedCounts, ratings, owners] = await Promise.all([
    roomIds.length ? Bed.aggregate([
      { $match: { room: { $in: roomIds } } },
      { $group: {
        _id: '$room', total: { $sum: 1 },
        available: { $sum: { $cond: [{ $and: [
          { $eq: ['$status', 'available'] }, { $lte: [{ $ifNull: ['$availableFrom', new Date(0)] }, now] }
        ] }, 1, 0] } },
        upcoming: { $sum: { $cond: [{ $and: [
          { $eq: ['$status', 'available'] }, { $gt: ['$availableFrom', now] }
        ] }, 1, 0] } },
        nextAvailableFrom: { $min: { $cond: [{ $and: [
          { $eq: ['$status', 'available'] }, { $gt: ['$availableFrom', now] }
        ] }, '$availableFrom', null] } },
        occupied: { $sum: { $cond: [{ $eq: ['$status', 'occupied'] }, 1, 0] } },
        reserved: { $sum: { $cond: [{ $eq: ['$status', 'reserved'] }, 1, 0] } }
      } }
    ]) : [],
    Review.aggregate([
      { $match: { property: { $in: ids }, moderationStatus: 'approved' } },
      { $group: { _id: '$property', count: { $sum: 1 }, average: { $avg: '$rating' } } }
    ]),
    User.find({ _id: { $in: properties.map(property => property.owner).filter(Boolean) } }).select('name isVerified').lean()
  ])
  const bedsByRoom = new Map(bedCounts.map(item => [String(item._id), item]))
  const roomsByProperty = new Map()
  for (const room of rooms) {
    const counts = bedsByRoom.get(String(room._id)) || { total: 0, available: 0, upcoming: 0, nextAvailableFrom: null, occupied: 0, reserved: 0 }
    const item = {
      id: String(room._id), name: room.name, type: room.type, capacity: room.capacity,
      rent: room.rent, deposit: room.deposit, electricity: room.electricity,
      addOnCharges: room.addOnCharges, amenities: room.amenities,
      totalBeds: counts.total, availableBeds: counts.available, occupiedBeds: counts.occupied,
      reservedBeds: counts.reserved, upcomingBeds: counts.upcoming, nextAvailableFrom: counts.nextAvailableFrom,
      vacancyRate: room.capacity ? counts.available / room.capacity : 0
    }
    const key = String(room.property)
    if (!roomsByProperty.has(key)) roomsByProperty.set(key, [])
    roomsByProperty.get(key).push(item)
  }
  const ratingsByProperty = new Map(ratings.map(item => [String(item._id), item]))
  const ownerById = new Map(owners.map(owner => [String(owner._id), owner]))

  return properties.map(property => {
    const propertyRooms = roomsByProperty.get(String(property._id)) || []
    const rating = ratingsByProperty.get(String(property._id))
    const owner = property.owner ? ownerById.get(String(property.owner)) : null
    return {
      ...property,
      id: String(property._id),
      latitude: property.location?.coordinates?.[1] ?? null,
      longitude: property.location?.coordinates?.[0] ?? null,
      rooms: propertyRooms,
      availableBeds: propertyRooms.reduce((sum, room) => sum + room.availableBeds, 0),
      totalBeds: propertyRooms.reduce((sum, room) => sum + room.totalBeds, 0),
      startingRent: propertyRooms.length ? Math.min(...propertyRooms.map(room => room.rent)) : property.advertisedRent ?? null,
      reviewCount: rating?.count || 0,
      rating: rating ? Math.round(rating.average * 10) / 10 : null,
      ownerName: owner?.name || null,
      ownerVerified: Boolean(owner?.isVerified),
      owner: property.owner ? String(property.owner) : null
    }
  })
}

export function buildPropertyFilter(query) {
  const filter = {
    approvalStatus: 'approved', isActive: true, 'location.type': 'Point',
    'location.coordinates.0': { $type: 'number' }, 'location.coordinates.1': { $type: 'number' }
  }
  if (query.city) filter.city = new RegExp(`^${escapeRegex(query.city.trim())}$`, 'i')
  if (query.campus) filter.campus = new RegExp(escapeRegex(query.campus.trim()), 'i')
  if (query.locality) filter.locality = new RegExp(escapeRegex(query.locality.trim()), 'i')
  if (query.genderPolicy) filter.genderPolicy = query.genderPolicy
  if (query.pets === 'true') filter.petsAllowed = true
  if (query.studyFriendly === 'true') filter.studyFriendly = true
  if (query.amenity) filter.amenities = { $all: query.amenity.split(',').filter(Boolean).slice(0, 8) }
  if (query.q?.trim()) {
    const term = new RegExp(escapeRegex(query.q.trim().slice(0, 100)), 'i')
    filter.$or = [{ name: term }, { locality: term }, { city: term }, { campus: term }, { address: term }]
  }
  return filter
}

export async function matchingRoomFilter(query) {
  const filter = { isActive: true }
  if (query.minRent != null && query.minRent !== '') filter.rent = { ...filter.rent, $gte: Number(query.minRent) }
  if (query.maxRent != null && query.maxRent !== '') filter.rent = { ...filter.rent, $lte: Number(query.maxRent) }
  if (query.roomType) filter.type = query.roomType
  return filter
}

export async function findPublicProperty(identifier) {
  const key = String(identifier)
  const match = /^[a-f\d]{24}$/i.test(key) ? { _id: key } : { slug: key.toLowerCase() }
  return Property.findOne({
    ...match, approvalStatus: 'approved', isActive: true, 'location.type': 'Point',
    'location.coordinates.0': { $type: 'number' }, 'location.coordinates.1': { $type: 'number' }
  }).lean()
}
