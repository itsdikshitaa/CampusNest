import mongoose from 'mongoose'

const visitSchema = new mongoose.Schema({
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  desiredAt: { type: Date, required: true },
  note: { type: String, trim: true, maxlength: 700 },
  status: { type: String, enum: ['pending', 'accepted', 'rejected', 'cancelled', 'completed'], default: 'pending', index: true },
  ownerNote: { type: String, trim: true, maxlength: 500 },
  decidedAt: Date
}, { timestamps: true, versionKey: false })

visitSchema.index({ tenant: 1, createdAt: -1 })
visitSchema.index({ owner: 1, status: 1, desiredAt: 1 })

export default mongoose.models.Visit || mongoose.model('Visit', visitSchema)
