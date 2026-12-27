import { z } from 'zod'
import { propertyAmenities } from './models/Property.js'

const cleanText = (min, max) => z.string().trim().min(min).max(max)
const photo = z.object({
  url: z.string().trim().min(1).max(1200).refine(value => value.startsWith('/images/') || /^https:\/\//i.test(value), 'Use an HTTPS image URL or a sample image path.'),
  alt: z.string().trim().max(160).optional(),
  position: z.number().int().min(0).max(20).optional()
})

export const registerSchema = z.strictObject({
  name: cleanText(2, 80),
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(10).max(128),
  role: z.enum(['tenant', 'owner']).default('tenant'),
  phone: z.string().trim().max(30).optional()
})

export const loginSchema = z.strictObject({ email: z.email().trim().toLowerCase(), password: z.string().min(1).max(128) })

const propertyFields = z.strictObject({
  name: cleanText(3, 100),
  description: cleanText(20, 1600),
  address: cleanText(4, 220),
  locality: cleanText(2, 100),
  city: cleanText(2, 80),
  state: cleanText(2, 80).default('Punjab'),
  campus: cleanText(2, 100),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  genderPolicy: z.enum(['women', 'men', 'co-ed']),
  amenities: z.array(z.enum(propertyAmenities)).max(20).default([]),
  photos: z.array(photo).max(12).default([]),
  houseRules: z.array(cleanText(2, 160)).max(20).default([]),
  petsAllowed: z.boolean().default(false),
  studyFriendly: z.boolean().default(false)
})

export const propertySchema = propertyFields

export const propertyUpdateSchema = propertyFields.partial()
  .extend({ latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional() })
  .refine(data => {
    const hasLatitude = data.latitude !== undefined
    const hasLongitude = data.longitude !== undefined
    return hasLatitude === hasLongitude
  }, { message: 'Provide both map coordinates together.', path: ['latitude'] })

export const roomSchema = z.strictObject({
  name: cleanText(2, 80),
  type: z.enum(['private', 'double', 'triple', 'dorm', 'suite']),
  capacity: z.number().int().min(1).max(20),
  rent: z.number().int().min(1).max(1000000),
  deposit: z.number().int().min(0).max(10000000),
  electricity: z.strictObject({ billing: z.enum(['included', 'metered', 'fixed']), amount: z.number().min(0).max(100000) }),
  addOnCharges: z.array(z.strictObject({ name: cleanText(2, 60), amount: z.number().min(0).max(100000), frequency: z.enum(['monthly', 'one-time']) })).max(12).default([]),
  amenities: z.array(cleanText(2, 60)).max(20).default([]),
  isActive: z.boolean().optional()
})
export const roomUpdateSchema = roomSchema.partial()

export const bedUpdateSchema = z.strictObject({
  status: z.enum(['available', 'reserved', 'occupied', 'maintenance']),
  type: z.enum(['single', 'bunk-lower', 'bunk-upper']).optional(),
  availableFrom: z.iso.date().nullable().optional()
})

export const visitSchema = z.strictObject({
  propertyId: z.string().regex(/^[a-f\d]{24}$/i),
  desiredAt: z.iso.datetime(),
  note: z.string().trim().max(700).optional()
})

export const visitDecisionSchema = z.strictObject({
  status: z.enum(['accepted', 'rejected', 'completed']),
  ownerNote: z.string().trim().max(500).optional()
})

export const reviewSchema = z.strictObject({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(100).optional(),
  body: cleanText(20, 1800)
})

export const moderationSchema = z.strictObject({
  status: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(500).optional()
})

export const verificationSchema = z.strictObject({ isVerified: z.boolean(), status: z.enum(['active', 'suspended']).optional() })
export const propertyVerificationSchema = z.strictObject({ isVerified: z.boolean() })

export const propertyQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  city: z.string().trim().max(80).optional(),
  campus: z.string().trim().max(100).optional(),
  locality: z.string().trim().max(100).optional(),
  genderPolicy: z.enum(['women', 'men', 'co-ed']).optional(),
  minRent: z.coerce.number().int().min(0).max(1000000).optional(),
  maxRent: z.coerce.number().int().min(0).max(1000000).optional(),
  roomType: z.enum(['private', 'double', 'triple', 'dorm', 'suite']).optional(),
  amenity: z.string().trim().max(240).optional(),
  pets: z.enum(['true', 'false']).optional(),
  studyFriendly: z.enum(['true', 'false']).optional(),
  sort: z.enum(['recommended', 'rent', 'rating', 'vacancy']).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
  limit: z.coerce.number().int().min(1).max(48).optional()
}).refine(data => data.minRent == null || data.maxRent == null || data.minRent <= data.maxRent, {
  message: 'Minimum rent cannot exceed maximum rent.', path: ['minRent']
})

