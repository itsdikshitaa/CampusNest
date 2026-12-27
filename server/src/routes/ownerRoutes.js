import { Router } from 'express'
import {
  archiveProperty, createProperty, createRoom, listMine, listRoomBeds,
  ownerVisits, removeRoom, updateBed, updateProperty, updateRoom
} from '../controllers/ownerController.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validate } from '../utils/errors.js'
import { bedUpdateSchema, propertySchema, propertyUpdateSchema, roomSchema, roomUpdateSchema, visitDecisionSchema } from '../schemas.js'
import { decideVisit } from '../controllers/workflowController.js'
import { requireObjectId } from '../utils/ids.js'

const router = Router()
router.use(requireAuth, requireRole('owner'))
router.get('/properties', listMine)
router.post('/properties', validate(propertySchema), createProperty)
router.patch('/properties/:id', requireObjectId('id'), validate(propertyUpdateSchema), updateProperty)
router.delete('/properties/:id', requireObjectId('id'), archiveProperty)
router.post('/properties/:propertyId/rooms', requireObjectId('propertyId'), validate(roomSchema), createRoom)
router.get('/rooms/:roomId/beds', requireObjectId('roomId'), listRoomBeds)
router.patch('/rooms/:roomId', requireObjectId('roomId'), validate(roomUpdateSchema), updateRoom)
router.delete('/rooms/:roomId', requireObjectId('roomId'), removeRoom)
router.patch('/beds/:bedId', requireObjectId('bedId'), validate(bedUpdateSchema), updateBed)
router.get('/visits', ownerVisits)
router.patch('/visits/:visitId', requireObjectId('visitId'), validate(visitDecisionSchema), decideVisit)
export default router
