const mongoose = require('mongoose');
const { Schema } = mongoose;

const UserSchema = new Schema(
  {
    name: { type: String, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
    // Optional phone login identifier, stored normalised (+91XXXXXXXXXX).
    // Sparse unique: many users may have no phone, but no two share one.
    // Future hook: phone OTP login can be added later by verifying this
    // number and flipping phoneVerified / authProvider — no OTP for now.
    phone: { type: String, trim: true, unique: true, sparse: true, index: true },
    phoneVerified: { type: Boolean, default: false },
    authProvider: { type: String, enum: ['password', 'phone-otp'], default: 'password' },
    // Forgot-password: only the SHA-256 hash of the emailed token is stored.
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', UserSchema);
