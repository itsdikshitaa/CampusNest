import { Router } from 'express'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validate } from '../utils/errors.js'
import { propertyQuerySchema, reviewSchema, visitSchema } from '../schemas.js'
import {
  addWishlist, cancelVisit, findMatches, listMyReviews, listWishlist,
  removeWishlist, requestVisit, submitReview, tenantVisits
} from '../controllers/workflowController.js'
import { requireObjectId } from '../utils/ids.js'

const router = Router()
router.get('/matches', requireAuth, requireRole('tenant'), validate(propertyQuerySchema, 'query'), findMatches)
router.get('/wishlist', requireAuth, requireRole('tenant'), listWishlist)
router.post('/wishlist/:propertyId', requireAuth, requireRole('tenant'), requireObjectId('propertyId'), addWishlist)
router.delete('/wishlist/:propertyId', requireAuth, requireRole('tenant'), requireObjectId('propertyId'), removeWishlist)
router.get('/visits', requireAuth, requireRole('tenant'), tenantVisits)
router.post('/visits', requireAuth, requireRole('tenant'), validate(visitSchema), requestVisit)
router.patch('/visits/:visitId/cancel', requireAuth, requireRole('tenant'), requireObjectId('visitId'), cancelVisit)
router.post('/properties/:propertyId/reviews', requireAuth, requireRole('tenant'), requireObjectId('propertyId'), validate(reviewSchema), submitReview)
router.get('/reviews/mine', requireAuth, requireRole('tenant'), listMyReviews)
export default router
