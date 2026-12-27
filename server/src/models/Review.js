import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema({
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  title: { type: String, trim: true, maxlength: 100 },
  body: { type: String, trim: true, required: true, minlength: 20, maxlength: 1800 },
  moderationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  moderatorNote: { type: String, trim: true, maxlength: 500 },
  ownerReply: { type: String, trim: true, maxlength: 1000 }
}, { timestamps: true, versionKey: false })

reviewSchema.index({ property: 1, tenant: 1 }, { unique: true })
reviewSchema.index({ property: 1, moderationStatus: 1, createdAt: -1 })

export default mongoose.models.Review || mongoose.model('Review', reviewSchema)
