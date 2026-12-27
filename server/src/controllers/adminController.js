import { Property, Review, User, Visit } from '../models/index.js'
import { serializeProperties } from '../services/propertyService.js'
import { AppError, asyncHandler } from '../utils/errors.js'

export const adminOverview = asyncHandler(async (req, res) => {
  const [pendingProperties, pendingReviews, owners, tenants, visits] = await Promise.all([
    Property.countDocuments({ approvalStatus: 'pending', isActive: true }),
    Review.countDocuments({ moderationStatus: 'pending' }),
    User.countDocuments({ role: 'owner', status: 'active' }),
    User.countDocuments({ role: 'tenant', status: 'active' }),
    Visit.countDocuments({ status: 'pending' })
  ])
  res.json({ counts: { pendingProperties, pendingReviews, owners, tenants, pendingVisits: visits } })
})

export const reviewQueue = asyncHandler(async (req, res) => {
  const [properties, reviews] = await Promise.all([
    Property.find({ approvalStatus: 'pending', isActive: true }).sort({ createdAt: 1 }).limit(100).lean(),
    Review.find({ moderationStatus: 'pending' }).sort({ createdAt: 1 }).limit(100)
      .populate('tenant', 'name email').populate('property', 'name locality city').lean()
  ])
  res.json({
    properties: await serializeProperties(properties),
    reviews: reviews.map(review => ({
      id: String(review._id), rating: review.rating, title: review.title, body: review.body,
      createdAt: review.createdAt, tenant: review.tenant, property: review.property
    }))
  })
})

export const adminProperties = asyncHandler(async (req, res) => {
  const filter = { isActive: true }
  if (['pending', 'approved', 'rejected'].includes(req.query.status)) filter.approvalStatus = req.query.status
  const properties = await Property.find(filter).sort({ updatedAt: -1 }).limit(100).lean()
  res.json({ items: await serializeProperties(properties) })
})

export const moderateProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.propertyId)
  if (!property) throw new AppError(404, 'Property unavailable.', 'PROPERTY_NOT_FOUND')
  if (req.validated.body.status === 'approved' && property.location?.coordinates?.length !== 2) {
    throw new AppError(409, 'Add a map pin before approving this listing.', 'PROPERTY_LOCATION_REQUIRED')
  }
  property.approvalStatus = req.validated.body.status
  property.rejectionReason = req.validated.body.status === 'rejected' ? req.validated.body.note || 'Please review the listing details.' : undefined
  await property.save()
  res.json({ id: String(property._id), approvalStatus: property.approvalStatus, rejectionReason: property.rejectionReason })
})

export const verifyProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.propertyId)
  if (!property) throw new AppError(404, 'Property unavailable.', 'PROPERTY_NOT_FOUND')
  if (property.approvalStatus !== 'approved' && req.validated.body.isVerified) {
    throw new AppError(409, 'Approve the listing before marking it verified.', 'PROPERTY_NOT_APPROVED')
  }
  property.isVerified = req.validated.body.isVerified
  await property.save()
  res.json({ id: String(property._id), isVerified: property.isVerified })
})

export const moderateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.reviewId)
  if (!review) throw new AppError(404, 'Review unavailable.', 'REVIEW_NOT_FOUND')
  review.moderationStatus = req.validated.body.status
  review.moderatorNote = req.validated.body.note || ''
  await review.save()
  res.json({ id: String(review._id), moderationStatus: review.moderationStatus })
})

export const listUsers = asyncHandler(async (req, res) => {
  const filter = {}
  if (['tenant', 'owner', 'admin'].includes(req.query.role)) filter.role = req.query.role
  if (['active', 'suspended'].includes(req.query.status)) filter.status = req.query.status
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(req.query.limit) || 50))
  const [items, total] = await Promise.all([
    User.find(filter).select('name email role phone isVerified status createdAt').sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).lean(),
    User.countDocuments(filter)
  ])
  res.json({ items: items.map(user => ({ ...user, id: String(user._id) })), page, pageSize, total })
})

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId)
  if (!user) throw new AppError(404, 'User unavailable.', 'USER_NOT_FOUND')
  if (user.role === 'admin' && req.validated.body.status === 'suspended') {
    throw new AppError(409, 'Admin accounts cannot be suspended here.', 'ADMIN_PROTECTED')
  }
  if (req.validated.body.isVerified != null) user.isVerified = req.validated.body.isVerified
  if (req.validated.body.status) user.status = req.validated.body.status
  await user.save()
  res.json({ id: String(user._id), role: user.role, isVerified: user.isVerified, status: user.status })
})
