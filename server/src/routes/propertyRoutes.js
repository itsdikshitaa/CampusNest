import { Router } from 'express'
import { getProperty, listProperties } from '../controllers/propertyController.js'
import { validate } from '../utils/errors.js'
import { propertyQuerySchema } from '../schemas.js'

const router = Router()
router.get('/', validate(propertyQuerySchema, 'query'), listProperties)
router.get('/:identifier', getProperty)
export default router
