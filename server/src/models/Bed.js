import mongoose from 'mongoose'

const bedSchema = new mongoose.Schema({
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
  label: { type: String, trim: true, required: true, maxlength: 40 },
  type: { type: String, enum: ['single', 'bunk-lower', 'bunk-upper'], default: 'single' },
  status: { type: String, enum: ['available', 'reserved', 'occupied', 'maintenance'], default: 'available', index: true },
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  availableFrom: { type: Date }
}, { timestamps: true, versionKey: false })

bedSchema.index({ room: 1, label: 1 }, { unique: true })
bedSchema.index({ room: 1, status: 1 })

export default mongoose.models.Bed || mongoose.model('Bed', bedSchema)
