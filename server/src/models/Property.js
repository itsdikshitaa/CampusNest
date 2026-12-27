import mongoose from 'mongoose'

export const propertyAmenities = [
  'Wi-Fi', 'Meals', 'Laundry', 'Housekeeping', 'Power backup', 'Air conditioning',
  'Study desk', 'Parking', 'CCTV', 'Gym', 'Common kitchen', 'Pet friendly', 'Water purifier'
]

const geoPointSchema = new mongoose.Schema({
  type: { type: String, enum: ['Point'], required: true },
  coordinates: { type: [Number], required: true, default: undefined, validate: values => values.length === 2 }
}, { _id: false })

const propertySchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  name: { type: String, trim: true, required: true, minlength: 3, maxlength: 100 },
  slug: { type: String, required: true, unique: true, lowercase: true, index: true },
  description: { type: String, trim: true, required: true, maxlength: 1600 },
  address: { type: String, trim: true, required: true, maxlength: 220 },
  locality: { type: String, trim: true, required: true, maxlength: 100, index: true },
  city: { type: String, trim: true, required: true, maxlength: 80, index: true },
  state: { type: String, trim: true, default: 'Punjab', maxlength: 80 },
  campus: { type: String, trim: true, required: true, maxlength: 100, index: true },
  location: { type: geoPointSchema, default: undefined },
  genderPolicy: { type: String, enum: ['women', 'men', 'co-ed'], required: true, index: true },
  amenities: [{ type: String, enum: propertyAmenities }],
  photos: [{
    url: { type: String, trim: true, required: true, maxlength: 1200 },
    alt: { type: String, trim: true, maxlength: 160 },
    position: { type: Number, min: 0, max: 20, default: 0 }
  }],
  houseRules: [{ type: String, trim: true, maxlength: 160 }],
  sources: [{ name: { type: String, trim: true, maxlength: 80 }, url: { type: String, trim: true, maxlength: 1200 } }],
  sourceCheckedAt: { type: String, maxlength: 20 },
  advertisedRent: { type: Number, min: 1, max: 1000000 },
  advertisedRentIsStartingAt: { type: Boolean, default: false },
  rentBasis: { type: String, enum: ['per bed / month', 'per room / month', 'per month'] },
  approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  rejectionReason: { type: String, trim: true, maxlength: 500 },
  isVerified: { type: Boolean, default: false, index: true },
  isDirectory: { type: Boolean, default: false },
  isDemo: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true, index: true },
  featured: { type: Boolean, default: false },
  petsAllowed: { type: Boolean, default: false },
  studyFriendly: { type: Boolean, default: false }
}, { timestamps: true, versionKey: false })

propertySchema.index({ location: '2dsphere' })
propertySchema.index({ approvalStatus: 1, city: 1, locality: 1, campus: 1 })
propertySchema.index({ name: 'text', locality: 'text', city: 'text', campus: 'text', description: 'text' })

export default mongoose.models.Property || mongoose.model('Property', propertySchema)
