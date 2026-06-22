const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User - Section 9.1 Roles & Permissions
 * Two base role types: Attorney (full access to matters they're responsible for or granted
 * access to) and Staff/Paralegal (configurable access, typically excluding billing rate
 * visibility and trust-level financial detail).
 */
const userSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordHash: { type: String, required: true },

    role: { type: String, enum: ['Attorney', 'Staff'], required: true },

    // Staff/Paralegal configurable access. Attorneys always have these true (enforced in pre-save).
    permissions: {
      viewBillingRates: { type: Boolean, default: false },
      viewTrustFinancialDetail: { type: Boolean, default: false },
      manageFirmSettings: { type: Boolean, default: false },
    },

    // Section 6.1 - firm-wide default rate per attorney (only meaningful for role=Attorney)
    defaultHourlyRate: { type: Number, default: null },

    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.pre('save', function (next) {
  if (this.role === 'Attorney') {
    this.permissions.viewBillingRates = true;
    this.permissions.viewTrustFinancialDetail = true;
  }
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.passwordHash);
};

userSchema.statics.hashPassword = function (plain) {
  return bcrypt.hash(plain, 10);
};

userSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
