const mongoose = require('mongoose');
const { Schema } = mongoose;

const STATUSES = ['active', 'paused', 'cancelled', 'trial'];
const BILLING_CYCLES = ['Weekly', 'Monthly', 'Quarterly', 'Yearly', 'Custom', 'One-time'];

const SubscriptionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    price: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: (v) => Number.isFinite(v),
        message: 'Price must be a finite number',
      },
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
      uppercase: true,
      match: [/^[A-Z]{3}$/, 'Currency must be a 3-letter code'],
    },
    billingCycle: { type: String, enum: BILLING_CYCLES, default: 'Monthly' },
    // Only meaningful when billingCycle === 'Custom'.
    cycleDays: { type: Number, min: 1, max: 3660 },
    startDate: { type: Date, default: Date.now },
    nextBillingDate: { type: Date },
    notes: { type: String, trim: true, maxlength: 2000 },
    // Lifecycle. `status` is authoritative; `isActive` / `isTrial` are
    // kept in sync for backward compatibility with older clients.
    status: { type: String, enum: STATUSES, index: true },
    isActive: { type: Boolean, default: true },
    isTrial: { type: Boolean, default: false },
    trialEndsAt: { type: Date },
    autoRenew: { type: Boolean, default: true },
    paymentMethod: { type: String, trim: true, maxlength: 60 },
    reminderDays: { type: Number, default: 3, min: 0, max: 365 },
    color: { type: String, trim: true, maxlength: 32 },
    website: { type: String, trim: true, maxlength: 500 },
    // Reminder de-dupe: last time a renewal reminder email was sent.
    lastReminderSentAt: { type: Date },
  },
  { timestamps: true }
);

SubscriptionSchema.index({ userId: 1, nextBillingDate: 1 });
SubscriptionSchema.index({ userId: 1, name: 1 });

SubscriptionSchema.path('cycleDays').validate(function validateCycleDays(value) {
  if (this.billingCycle === 'Custom') {
    return Number.isFinite(value) && value >= 1;
  }
  return true;
}, 'cycleDays is required for a Custom billing cycle');

// Derive status for legacy documents / payloads that only send
// isActive / isTrial, then keep the legacy flags synced with status.
SubscriptionSchema.pre('validate', function syncStatus(next) {
  if (!this.status) {
    if (this.isTrial) this.status = 'trial';
    else if (this.isActive === false) this.status = 'paused';
    else this.status = 'active';
  }
  this.isActive = this.status === 'active' || this.status === 'trial';
  this.isTrial = this.status === 'trial';
  next();
});

module.exports = mongoose.model('Subscription', SubscriptionSchema);
module.exports.STATUSES = STATUSES;
module.exports.BILLING_CYCLES = BILLING_CYCLES;
