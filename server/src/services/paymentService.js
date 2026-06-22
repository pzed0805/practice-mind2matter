const { Payment, Invoice, Matter } = require('../models');
const { addTimelineEntry } = require('./matterTimelineService');
const { logAction } = require('./auditLogService');

/**
 * Payment service - Section 7.3 Billing & Payment
 * "Payment is processed via Stripe, embedded in the portal" - per build decision, this is
 * modeled rather than live-integrated: simulateGatewayCharge stands in for the real Stripe
 * call. Swapping in a real integration later means replacing only that one function; every
 * downstream effect (invoice status, retainer tracking, timeline, failure notification) is
 * already wired to the Payment record's outcome, exactly as the spec describes.
 *
 * "On successful Stripe payment, the system automatically: marks the invoice Paid or
 * Partially Paid depending on amount received, logs a payment entry on the matter timeline,
 * and - if the payment is tagged as a retainer payment rather than an invoice payment -
 * updates the Retainer Tracking fields to collected."
 *
 * "Failed or disputed Stripe payments revert the invoice to its prior status and generate a
 * notification to the attorney/staff, not a silent failure."
 */

// Stand-in for a real Stripe PaymentIntent confirm call.
function simulateGatewayCharge({ amount, simulateOutcome = 'Succeeded' }) {
  return {
    gatewayPaymentIntentId: `sim_pi_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    status: simulateOutcome, // 'Succeeded' | 'Failed' | 'Disputed'
    failureReason: simulateOutcome === 'Failed' ? 'Card declined (simulated)' : null,
  };
}

async function processClientPortalPayment({
  firmId,
  matterId,
  clientId,
  amount,
  paymentType, // 'InvoicePayment' | 'RetainerPayment'
  invoiceId = null,
  simulateOutcome = 'Succeeded', // for demo/testing without a live gateway
}) {
  if (paymentType === 'InvoicePayment' && !invoiceId) {
    throw new Error('invoiceId is required for an InvoicePayment.');
  }

  let priorInvoiceStatus = null;
  let invoice = null;
  if (invoiceId) {
    invoice = await Invoice.findById(invoiceId);
    if (!invoice) throw new Error('Invoice not found');
    priorInvoiceStatus = invoice.status;
  }

  const gatewayResult = simulateGatewayCharge({ amount, simulateOutcome });

  const payment = await Payment.create({
    firm: firmId,
    matter: matterId,
    client: clientId,
    paymentType,
    invoice: invoiceId,
    amount,
    gatewayPaymentIntentId: gatewayResult.gatewayPaymentIntentId,
    status: gatewayResult.status,
    failureReason: gatewayResult.failureReason,
    initiatedBy: 'Client',
  });

  if (gatewayResult.status === 'Succeeded') {
    if (paymentType === 'InvoicePayment' && invoice) {
      invoice.amountPaid = Math.round((invoice.amountPaid + amount + Number.EPSILON) * 100) / 100;
      invoice.status = invoice.amountPaid >= invoice.total ? 'Paid' : 'Partially Paid';
      await invoice.save();
    }

    if (paymentType === 'RetainerPayment') {
      const matter = await Matter.findById(matterId);
      matter.retainer.amountCollected = Math.round((matter.retainer.amountCollected + amount + Number.EPSILON) * 100) / 100;
      matter.retainer.collected = matter.retainer.amountCollected >= matter.retainer.amountAgreed;
      matter.retainer.dateCollected = new Date();
      await matter.save();
    }

    await addTimelineEntry({
      firm: firmId,
      matter: matterId,
      type: 'Payment',
      title: paymentType === 'RetainerPayment' ? 'Retainer payment received' : 'Invoice payment received',
      description: `$${amount} received via portal payment.`,
      refModel: 'Payment',
      refId: payment._id,
      actorType: 'Client',
      isClientCommunication: false,
    });

    await logAction({
      firm: firmId,
      actingClient: clientId,
      actorType: 'Client',
      actionType: 'Payment',
      recordModel: 'Payment',
      recordId: payment._id,
      description: `Client paid $${amount} (${paymentType}) on matter ${matterId}.`,
    });
  } else {
    // Failed/disputed: revert invoice to its prior status, no silent failure
    if (invoice && priorInvoiceStatus) {
      invoice.status = priorInvoiceStatus;
      await invoice.save();
    }

    await logAction({
      firm: firmId,
      actingClient: clientId,
      actorType: 'Client',
      actionType: 'Payment',
      recordModel: 'Payment',
      recordId: payment._id,
      description: `Payment of $${amount} ${gatewayResult.status.toLowerCase()} on matter ${matterId}: ${gatewayResult.failureReason || 'disputed'}.`,
    });

    // Notification to attorney/staff - modeled as an audit-visible flag; a real deployment
    // would also push this through notificationService's email channel.
    await addTimelineEntry({
      firm: firmId,
      matter: matterId,
      type: 'Payment',
      title: `Payment ${gatewayResult.status.toLowerCase()}`,
      description: `Attempted payment of $${amount} did not succeed: ${gatewayResult.failureReason || 'disputed'}.`,
      refModel: 'Payment',
      refId: payment._id,
      actorType: 'System',
    });
  }

  return payment;
}

module.exports = { processClientPortalPayment, simulateGatewayCharge };
