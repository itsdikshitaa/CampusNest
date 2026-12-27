import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, trim: true, required: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['tenant', 'owner', 'admin'], default: 'tenant', index: true },
  phone: { type: String, trim: true, maxlength: 30 },
  status: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },
  isVerified: { type: Boolean, default: false, index: true },
  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Property' }],
  refreshTokenHash: { type: String, select: false },
  refreshTokenExpiresAt: { type: Date, select: false }
}, { timestamps: true, versionKey: false })

userSchema.index({ role: 1, status: 1, createdAt: -1 })

export default mongoose.models.User || mongoose.model('User', userSchema)
