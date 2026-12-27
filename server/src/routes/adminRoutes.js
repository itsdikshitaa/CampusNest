import { Router } from 'express'
import { adminOverview, adminProperties, listUsers, moderateProperty, moderateReview, reviewQueue, updateUser, verifyProperty } from '../controllers/adminController.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validate } from '../utils/errors.js'
import { moderationSchema, propertyVerificationSchema, verificationSchema } from '../schemas.js'
import { requireObjectId } from '../utils/ids.js'

const router = Router()
router.use(requireAuth, requireRole('admin'))
router.get('/overview', adminOverview)
router.get('/queue', reviewQueue)
router.get('/properties', adminProperties)
router.patch('/properties/:propertyId', requireObjectId('propertyId'), validate(moderationSchema), moderateProperty)
router.patch('/properties/:propertyId/verification', requireObjectId('propertyId'), validate(propertyVerificationSchema), verifyProperty)
router.patch('/reviews/:reviewId', requireObjectId('reviewId'), validate(moderationSchema), moderateReview)
router.get('/users', listUsers)
router.patch('/users/:userId', requireObjectId('userId'), validate(verificationSchema), updateUser)
export default router
