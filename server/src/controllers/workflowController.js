import { Property, Review, Room, User, Visit } from '../models/index.js'
import { buildPropertyFilter, matchingRoomFilter, serializeProperties } from '../services/propertyService.js'
import { AppError, asyncHandler } from '../utils/errors.js'

export const listWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('wishlist').lean()
  const properties = await Property.find({ _id: { $in: user?.wishlist || [] }, approvalStatus: 'approved', isActive: true }).lean()
  res.json({ items: await serializeProperties(properties) })
})

export const addWishlist = asyncHandler(async (req, res) => {
  const property = await Property.findOne({ _id: req.params.propertyId, approvalStatus: 'approved', isActive: true })
  if (!property) throw new AppError(404, 'This property is unavailable.', 'PROPERTY_NOT_FOUND')
  await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: property._id } })
  res.status(204).end()
})

export const removeWishlist = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: req.params.propertyId } })
  res.status(204).end()
})

export const requestVisit = asyncHandler(async (req, res) => {
  const { propertyId, desiredAt, note } = req.validated.body
  const property = await Property.findOne({ _id: propertyId, approvalStatus: 'approved', isActive: true })
  if (!property) throw new AppError(404, 'This property is unavailable.', 'PROPERTY_NOT_FOUND')
  if (!property.owner) throw new AppError(409, 'This directory entry does not accept visit requests.', 'VISITS_UNAVAILABLE')
  const when = new Date(desiredAt)
  if (when <= new Date() || when > Date.now() + 90 * 86400000) {
    throw new AppError(400, 'Choose a future date within the next 90 days.', 'VISIT_DATE_RANGE')
  }
  const visit = await Visit.create({ property: property._id, tenant: req.user._id, owner: property.owner, desiredAt: when, note })
  res.status(201).json({ visit: { id: String(visit._id), status: visit.status, desiredAt: visit.desiredAt, property: property.name } })
})

export const tenantVisits = asyncHandler(async (req, res) => {
  const visits = await Visit.find({ tenant: req.user._id }).sort({ desiredAt: -1 }).limit(100)
    .populate('property', 'name locality city slug photos').lean()
  res.json({ items: visits.map(visit => ({
    id: String(visit._id), status: visit.status, desiredAt: visit.desiredAt,
    note: visit.note, ownerNote: visit.ownerNote, createdAt: visit.createdAt,
    property: visit.property && { id: String(visit.property._id), name: visit.property.name, locality: visit.property.locality, city: visit.property.city, slug: visit.property.slug, photos: visit.property.photos }
  })) })
})

export const cancelVisit = asyncHandler(async (req, res) => {
  const visit = await Visit.findOne({ _id: req.params.visitId, tenant: req.user._id })
  if (!visit) throw new AppError(404, 'Visit request unavailable.', 'VISIT_NOT_FOUND')
  if (!['pending', 'accepted'].includes(visit.status)) throw new AppError(409, 'This visit can no longer be cancelled.', 'VISIT_STATE_CONFLICT')
  visit.status = 'cancelled'
  await visit.save()
  res.json({ id: String(visit._id), status: visit.status })
})

export const decideVisit = asyncHandler(async (req, res) => {
  const visit = await Visit.findOne({ _id: req.params.visitId, owner: req.user._id })
  if (!visit) throw new AppError(404, 'Visit request unavailable.', 'VISIT_NOT_FOUND')
  const { status, ownerNote } = req.validated.body
  const valid = status === 'completed' ? visit.status === 'accepted' : visit.status === 'pending'
  if (!valid) throw new AppError(409, 'This visit status changed. Refresh and try again.', 'VISIT_STATE_CONFLICT')
  visit.status = status
  visit.ownerNote = ownerNote || ''
  visit.decidedAt = new Date()
  await visit.save()
  res.json({ id: String(visit._id), status: visit.status, ownerNote: visit.ownerNote })
})

export const submitReview = asyncHandler(async (req, res) => {
  const property = await Property.findOne({ _id: req.params.propertyId, approvalStatus: 'approved', isActive: true })
  if (!property) throw new AppError(404, 'This property is unavailable.', 'PROPERTY_NOT_FOUND')
  const review = await Review.create({ property: property._id, tenant: req.user._id, ...req.validated.body, moderationStatus: 'pending' })
  res.status(201).json({ review: { id: String(review._id), moderationStatus: review.moderationStatus, message: 'Your review is queued for moderation.' } })
})

export const listMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ tenant: req.user._id }).sort({ createdAt: -1 }).populate('property', 'name slug').lean()
  res.json({ items: reviews.map(review => ({ id: String(review._id), rating: review.rating, title: review.title, body: review.body, moderationStatus: review.moderationStatus, createdAt: review.createdAt, property: review.property })) })
})

export const findMatches = asyncHandler(async (req, res) => {
  const query = req.validated.query
  const filter = buildPropertyFilter(query)
  const roomFilter = await matchingRoomFilter(query)
  if (Object.keys(roomFilter).some(key => key !== 'isActive')) {
    const ids = await Room.distinct('property', roomFilter)
    filter._id = { $in: ids }
  }
  const documents = await Property.find(filter).sort({ featured: -1, createdAt: -1 }).limit(100).lean()
  const properties = await serializeProperties(documents, roomFilter)
  const requestedAmenities = (query.amenity || '').split(',').filter(Boolean)
  const budget = Number(query.maxRent) || 0
  const matches = properties.map(property => {
    let score = 0
    const reasons = []
    if (!budget) score += 15
    else if (property.startingRent != null && property.startingRent <= budget) { score += 35; reasons.push('Within your budget') }
    else if (property.startingRent != null) score += Math.max(0, 20 - Math.floor((property.startingRent - budget) / 1000))
    if (!query.genderPolicy) score += 15
    else if (property.genderPolicy === query.genderPolicy) { score += 25; reasons.push('Matches your preferred policy') }
    if (requestedAmenities.length) {
      const found = requestedAmenities.filter(item => property.amenities.includes(item)).length
      score += Math.round(25 * found / requestedAmenities.length)
      if (found) reasons.push(`${found} preferred ${found === 1 ? 'amenity' : 'amenities'}`)
    }
    if (query.pets === 'true' && property.petsAllowed) { score += 10; reasons.push('Pets are welcome') }
    if (query.studyFriendly === 'true' && property.studyFriendly) { score += 10; reasons.push('Study-friendly setup') }
    return { ...property, matchScore: Math.min(100, score), matchReasons: reasons }
  }).sort((a, b) => b.matchScore - a.matchScore || (b.rating || 0) - (a.rating || 0))
  res.json({ items: matches.slice(0, 24) })
})
