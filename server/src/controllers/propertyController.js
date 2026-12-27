import { Property, Review, Room } from '../models/index.js'
import { AppError, asyncHandler } from '../utils/errors.js'
import { buildPropertyFilter, matchingRoomFilter, serializeProperties, findPublicProperty } from '../services/propertyService.js'

export const listProperties = asyncHandler(async (req, res) => {
  const query = req.validated.query
  const filter = buildPropertyFilter(query)
  const roomFilter = await matchingRoomFilter(query)
  const hasRoomFilter = Object.keys(roomFilter).length > 1 || Object.keys(roomFilter).some(key => key !== 'isActive')
  if (hasRoomFilter) {
    const propertyIds = await Room.distinct('property', roomFilter)
    const eligibleProperties = [{ _id: { $in: propertyIds } }]
    const advertisedRent = {}
    if (query.minRent != null) advertisedRent.$gte = query.minRent
    if (query.maxRent != null) advertisedRent.$lte = query.maxRent
    if (!query.roomType && Object.keys(advertisedRent).length) {
      eligibleProperties.push({ isDirectory: true, advertisedRent })
    }
    filter.$and = [...(filter.$and || []), { $or: eligibleProperties }]
  }
  const page = Math.max(1, Number(query.page) || 1)
  const pageSize = Math.min(48, Math.max(1, Number(query.limit) || 24))
  const total = await Property.countDocuments(filter)
  const documents = await Property.find(filter)
    .sort({ featured: -1, isVerified: -1, createdAt: -1 })
    .skip((page - 1) * pageSize).limit(pageSize).lean()
  let properties = await serializeProperties(documents, roomFilter)
  if (query.sort === 'rent') properties.sort((a, b) => (a.startingRent ?? Infinity) - (b.startingRent ?? Infinity))
  if (query.sort === 'rating') properties.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
  if (query.sort === 'vacancy') properties.sort((a, b) => b.availableBeds - a.availableBeds)
  res.json({ items: properties, page, pageSize, total, pages: Math.ceil(total / pageSize) })
})

export const getProperty = asyncHandler(async (req, res) => {
  const property = await findPublicProperty(req.params.identifier)
  if (!property) throw new AppError(404, 'This property is unavailable.', 'PROPERTY_NOT_FOUND')
  const [serialized] = await serializeProperties([property])
  const reviews = await Review.find({ property: property._id, moderationStatus: 'approved' })
    .sort({ createdAt: -1 }).limit(20).populate('tenant', 'name').lean()
  res.json({ property: serialized, reviews: reviews.map(review => ({
    id: String(review._id), rating: review.rating, title: review.title, body: review.body,
    createdAt: review.createdAt, author: review.tenant?.name || 'Student'
  })) })
})
