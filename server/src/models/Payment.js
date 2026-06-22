const mongoose = require('mongoose');

/**
 * Payment - Section 7.3 Billing & Payment
 * Modeled (no live Stripe integration per build decision) - paymentService simulates the
 * Stripe payment_intent lifecycle so the rest of the system (invoice status updates,
 * retainer tracking, timeline logging, failure notifications) behaves identically to a
 * real integration and can be swapped later by replacing only paymentService's gateway call.
 */
const paymentSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
    matter: { type: mongoose.Schema.Types.ObjectId, ref: 'Matter', required: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },

    // What this payment is tagged as - determines downstream effect (Section 7.3)
    paymentType: { type: String, enum: ['InvoicePayment', 'RetainerPayment'], required: true },
    invoice: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', default: null }, // set when paymentType=InvoicePayment

    amount: { type: Number, required: true },

    // Simulated Stripe-style fields
    gatewayPaymentIntentId: { type: String, default: null },
    status: { type: String, enum: ['Succeeded', 'Failed', 'Disputed'], required: true },
    failureReason: { type: String, default: null },

    initiatedBy: { type: String, enum: ['Client', 'StaffManual'], default: 'Client' },
  },
  { timestamps: true }
);

paymentSchema.index({ matter: 1, createdAt: -1 });
paymentSchema.index({ invoice: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
