import mongoose from 'mongoose'

const chargeSchema = new mongoose.Schema({
  name: { type: String, trim: true, required: true, maxlength: 60 },
  amount: { type: Number, min: 0, max: 100000, required: true },
  frequency: { type: String, enum: ['monthly', 'one-time'], default: 'monthly' }
}, { _id: false })

const roomSchema = new mongoose.Schema({
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  name: { type: String, trim: true, required: true, minlength: 2, maxlength: 80 },
  type: { type: String, enum: ['private', 'double', 'triple', 'dorm', 'suite'], required: true },
  capacity: { type: Number, min: 1, max: 20, required: true },
  rent: { type: Number, min: 1, max: 1000000, required: true },
  deposit: { type: Number, min: 0, max: 10000000, required: true },
  electricity: {
    billing: { type: String, enum: ['included', 'metered', 'fixed'], default: 'included' },
    amount: { type: Number, min: 0, max: 100000, default: 0 }
  },
  addOnCharges: [chargeSchema],
  amenities: [{ type: String, trim: true, maxlength: 60 }],
  isActive: { type: Boolean, default: true, index: true }
}, { timestamps: true, versionKey: false })

roomSchema.index({ property: 1, isActive: 1, rent: 1 })

export default mongoose.models.Room || mongoose.model('Room', roomSchema)
