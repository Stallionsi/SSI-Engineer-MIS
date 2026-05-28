import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role:     { type: String, enum: ['admin', 'viewer', 'contributor'], default: 'viewer' },

  // ── Email verification ──────────────────────────────────────────────────────
  isVerified:               { type: Boolean, default: false },
  verificationToken:        { type: String,  default: null },   // SHA-256 hash
  verificationTokenExpires: { type: Date,    default: null },   // 24 h from registration

  // ── Password reset ──────────────────────────────────────────────────────────
  resetPasswordToken:   { type: String, default: null },        // SHA-256 hash
  resetPasswordExpires: { type: Date,   default: null },        // 15 min from request

}, { timestamps: true });

userSchema.pre('save', async function () {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

export default mongoose.model('User', userSchema);
