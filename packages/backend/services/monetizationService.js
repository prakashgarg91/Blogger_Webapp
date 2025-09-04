const Subscription = require('../models/Subscription');
const Payment = require('../models/Payment');
const User = require('../models/User');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const winston = require('winston');

// Configure logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/monetization.log' }),
    new winston.transports.Console()
  ]
});

class MonetizationService {
  constructor() {
    this.webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    this.plans = Subscription.getPlanPricing();
  }

  /**
   * Create Stripe customer for user
   * @param {Object} user - User object
   * @param {Object} billingInfo - Billing information
   * @returns {Promise<Object>} Stripe customer
   */
  async createCustomer(user, billingInfo = {}) {
    try {
      const customer = await stripe.customers.create({
        email: user.email,
        name: `${user.firstName} ${user.lastName}`,
        metadata: {
          userId: user._id.toString(),
          source: 'webapp'
        },
        address: billingInfo.address || {},
        phone: billingInfo.phone || null,
        tax_exempt: 'none',
        preferred_locales: ['en']
      });

      logger.info('Stripe customer created', {
        userId: user._id,
        customerId: customer.id
      });

      return customer;
    } catch (error) {
      logger.error('Error creating Stripe customer:', error);
      throw error;
    }
  }

  /**
   * Create subscription for user
   * @param {string} userId - User ID
   * @param {string} planId - Plan identifier
   * @param {string} paymentMethodId - Stripe payment method ID
   * @param {Object} options - Additional options
   * @returns {Promise<Object>} Subscription result
   */
  async createSubscription(userId, planId, paymentMethodId, options = {}) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const plan = this.plans[planId];
      if (!plan) {
        throw new Error('Invalid plan');
      }

      // Create or get customer
      let customer;
      const existingSubscription = await Subscription.findOne({ 
        user: userId, 
        status: { $in: ['active', 'trialing'] } 
      });

      if (existingSubscription) {
        customer = await stripe.customers.retrieve(existingSubscription.stripeCustomerId);
      } else {
        customer = await this.createCustomer(user, options.billingInfo);
      }

      // Attach payment method to customer
      await stripe.paymentMethods.attach(paymentMethodId, {
        customer: customer.id
      });

      // Set as default payment method
      await stripe.customers.update(customer.id, {
        invoice_settings: {
          default_payment_method: paymentMethodId
        }
      });

      // Create price if not exists
      let price;
      try {
        price = await stripe.prices.retrieve(`${planId}_${plan.interval}`);
      } catch (error) {
        price = await stripe.prices.create({
          unit_amount: plan.price,
          currency: plan.currency,
          recurring: { interval: plan.interval },
          product_data: {
            name: plan.name,
            description: `${plan.name} subscription plan`
          },
          metadata: {
            planId,
            interval: plan.interval
          }
        });
      }

      // Create subscription
      const stripeSubscription = await stripe.subscriptions.create({
        customer: customer.id,
        items: [{ price: price.id }],
        payment_behavior: 'default_incomplete',
        payment_settings: { save_default_payment_method: 'on_subscription' },
        expand: ['latest_invoice.payment_intent'],
        trial_period_days: options.trialDays || null,
        metadata: {
          userId: userId.toString(),
          planId,
          source: options.source || 'web'
        }
      });

      // Create subscription record
      const subscription = new Subscription({
        user: userId,
        team: options.teamId || null,
        stripeCustomerId: customer.id,
        stripeSubscriptionId: stripeSubscription.id,
        stripePriceId: price.id,
        plan: planId,
        planDetails: plan,
        status: stripeSubscription.status,
        currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
        currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
        trialStart: stripeSubscription.trial_start ? new Date(stripeSubscription.trial_start * 1000) : null,
        trialEnd: stripeSubscription.trial_end ? new Date(stripeSubscription.trial_end * 1000) : null,
        billing: options.billingInfo || {},
        metadata: {
          source: options.source || 'web',
          campaign: options.campaign || null,
          referral: options.referral || null
        }
      });

      await subscription.save();

      // Create initial payment record if payment intent exists
      if (stripeSubscription.latest_invoice.payment_intent) {
        await this.createPaymentRecord(stripeSubscription.latest_invoice.payment_intent, subscription);
      }

      logger.info('Subscription created', {
        userId,
        subscriptionId: subscription._id,
        planId,
        stripeSubscriptionId: stripeSubscription.id
      });

      return {
        success: true,
        subscription: subscription.getSummary(),
        clientSecret: stripeSubscription.latest_invoice.payment_intent?.client_secret,
        requiresAction: stripeSubscription.status === 'incomplete'
      };
    } catch (error) {
      logger.error('Error creating subscription:', error);
      throw error;
    }
  }

  /**
   * Update subscription plan
   * @param {string} subscriptionId - Subscription ID
   * @param {string} newPlanId - New plan identifier
   * @param {Object} options - Update options
   * @returns {Promise<Object>} Update result
   */
  async updateSubscription(subscriptionId, newPlanId, options = {}) {
    try {
      const subscription = await Subscription.findById(subscriptionId);
      if (!subscription) {
        throw new Error('Subscription not found');
      }

      const newPlan = this.plans[newPlanId];
      if (!newPlan) {
        throw new Error('Invalid plan');
      }

      // Create new price if needed
      let newPrice;
      try {
        newPrice = await stripe.prices.retrieve(`${newPlanId}_${newPlan.interval}`);
      } catch (error) {
        newPrice = await stripe.prices.create({
          unit_amount: newPlan.price,
          currency: newPlan.currency,
          recurring: { interval: newPlan.interval },
          product_data: {
            name: newPlan.name,
            description: `${newPlan.name} subscription plan`
          },
          metadata: {
            planId: newPlanId,
            interval: newPlan.interval
          }
        });
      }

      // Update Stripe subscription
      const stripeSubscription = await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        items: [{
          id: subscription.stripeSubscriptionId,
          price: newPrice.id
        }],
        proration_behavior: options.prorate ? 'create_prorations' : 'none'
      });

      // Update local subscription
      subscription.plan = newPlanId;
      subscription.planDetails = newPlan;
      subscription.stripePriceId = newPrice.id;
      subscription.currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
      subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
      
      await subscription.save();

      logger.info('Subscription updated', {
        subscriptionId,
        oldPlan: subscription.plan,
        newPlan: newPlanId
      });

      return {
        success: true,
        subscription: subscription.getSummary()
      };
    } catch (error) {
      logger.error('Error updating subscription:', error);
      throw error;
    }
  }

  /**
   * Cancel subscription
   * @param {string} subscriptionId - Subscription ID
   * @param {Object} options - Cancel options
   * @returns {Promise<Object>} Cancel result
   */
  async cancelSubscription(subscriptionId, options = {}) {
    try {
      const subscription = await Subscription.findById(subscriptionId);
      if (!subscription) {
        throw new Error('Subscription not found');
      }

      const { immediately = false, reason = 'user_requested' } = options;

      if (immediately) {
        // Cancel immediately
        await stripe.subscriptions.del(subscription.stripeSubscriptionId);
        subscription.status = 'canceled';
        subscription.canceledAt = new Date();
      } else {
        // Cancel at period end
        await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
          cancel_at_period_end: true,
          cancellation_details: {
            comment: reason
          }
        });
        subscription.cancelAtPeriodEnd = true;
      }

      await subscription.save();

      logger.info('Subscription cancelled', {
        subscriptionId,
        immediately,
        reason
      });

      return {
        success: true,
        subscription: subscription.getSummary(),
        message: immediately ? 'Subscription cancelled immediately' : 'Subscription will be cancelled at period end'
      };
    } catch (error) {
      logger.error('Error cancelling subscription:', error);
      throw error;
    }
  }

  /**
   * Reactivate cancelled subscription
   * @param {string} subscriptionId - Subscription ID
   * @returns {Promise<Object>} Reactivation result
   */
  async reactivateSubscription(subscriptionId) {
    try {
      const subscription = await Subscription.findById(subscriptionId);
      if (!subscription) {
        throw new Error('Subscription not found');
      }

      if (subscription.status === 'active') {
        throw new Error('Subscription is already active');
      }

      // Reactivate in Stripe
      await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: false
      });

      subscription.cancelAtPeriodEnd = false;
      subscription.status = 'active';
      
      await subscription.save();

      logger.info('Subscription reactivated', { subscriptionId });

      return {
        success: true,
        subscription: subscription.getSummary()
      };
    } catch (error) {
      logger.error('Error reactivating subscription:', error);
      throw error;
    }
  }

  /**
   * Get user's active subscription
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User subscription
   */
  async getUserSubscription(userId) {
    try {
      const subscription = await Subscription.findOne({
        user: userId,
        status: { $in: ['active', 'trialing', 'past_due'] }
      }).populate('user', 'firstName lastName email');

      if (!subscription) {
        return {
          success: true,
          subscription: null,
          plan: 'free'
        };
      }

      return {
        success: true,
        subscription: subscription.getSummary()
      };
    } catch (error) {
      logger.error('Error getting user subscription:', error);
      throw error;
    }
  }

  /**
   * Get user's payment history
   * @param {string} userId - User ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Payment history
   */
  async getPaymentHistory(userId, options = {}) {
    try {
      const { page = 1, limit = 20, status } = options;
      
      const payments = await Payment.findByUser(userId, {
        status,
        limit: parseInt(limit),
        skip: (parseInt(page) - 1) * parseInt(limit)
      });

      const total = await Payment.countDocuments({
        user: userId,
        ...(status && { status })
      });

      return {
        success: true,
        payments: payments.map(payment => payment.getSummary()),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Error getting payment history:', error);
      throw error;
    }
  }

  /**
   * Create payment method
   * @param {string} userId - User ID
   * @param {string} paymentMethodId - Stripe payment method ID
   * @returns {Promise<Object>} Payment method result
   */
  async createPaymentMethod(userId, paymentMethodId) {
    try {
      const subscription = await Subscription.findOne({
        user: userId,
        status: { $in: ['active', 'trialing'] }
      });

      if (!subscription) {
        throw new Error('No active subscription found');
      }

      // Attach payment method to customer
      await stripe.paymentMethods.attach(paymentMethodId, {
        customer: subscription.stripeCustomerId
      });

      // Set as default payment method
      await stripe.customers.update(subscription.stripeCustomerId, {
        invoice_settings: {
          default_payment_method: paymentMethodId
        }
      });

      logger.info('Payment method created', {
        userId,
        paymentMethodId
      });

      return {
        success: true,
        message: 'Payment method added successfully'
      };
    } catch (error) {
      logger.error('Error creating payment method:', error);
      throw error;
    }
  }

  /**
   * Get customer's payment methods
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Payment methods
   */
  async getPaymentMethods(userId) {
    try {
      const subscription = await Subscription.findOne({
        user: userId,
        status: { $in: ['active', 'trialing'] }
      });

      if (!subscription) {
        return {
          success: true,
          paymentMethods: []
        };
      }

      const paymentMethods = await stripe.paymentMethods.list({
        customer: subscription.stripeCustomerId,
        type: 'card'
      });

      return {
        success: true,
        paymentMethods: paymentMethods.data.map(pm => ({
          id: pm.id,
          type: pm.type,
          card: {
            brand: pm.card.brand,
            last4: pm.card.last4,
            expMonth: pm.card.exp_month,
            expYear: pm.card.exp_year,
            country: pm.card.country,
            funding: pm.card.funding
          },
          billingDetails: pm.billing_details
        }))
      };
    } catch (error) {
      logger.error('Error getting payment methods:', error);
      throw error;
    }
  }

  /**
   * Process refund
   * @param {string} paymentId - Payment ID
   * @param {number} amount - Refund amount in cents
   * @param {string} reason - Refund reason
   * @returns {Promise<Object>} Refund result
   */
  async processRefund(paymentId, amount, reason = 'requested_by_customer') {
    try {
      const payment = await Payment.findById(paymentId);
      if (!payment) {
        throw new Error('Payment not found');
      }

      if (payment.status !== 'succeeded') {
        throw new Error('Cannot refund unsuccessful payment');
      }

      // Create refund in Stripe
      const refund = await stripe.refunds.create({
        payment_intent: payment.stripePaymentIntentId,
        amount: amount || payment.amount,
        reason,
        metadata: {
          paymentId: paymentId.toString(),
          processedBy: 'system'
        }
      });

      // Add refund to payment record
      payment.addRefund({
        stripeRefundId: refund.id,
        amount: refund.amount,
        reason,
        status: refund.status,
        metadata: { refundId: refund.id }
      });

      await payment.save();

      logger.info('Refund processed', {
        paymentId,
        refundId: refund.id,
        amount: refund.amount
      });

      return {
        success: true,
        refund: {
          id: refund.id,
          amount: (refund.amount / 100).toFixed(2),
          status: refund.status
        }
      };
    } catch (error) {
      logger.error('Error processing refund:', error);
      throw error;
    }
  }

  /**
   * Handle Stripe webhook
   * @param {string} payload - Webhook payload
   * @param {string} signature - Webhook signature
   * @returns {Promise<Object>} Webhook result
   */
  async handleWebhook(payload, signature) {
    try {
      const event = stripe.webhooks.constructEvent(
        payload,
        signature,
        this.webhookSecret
      );

      logger.info('Webhook received', { type: event.type, id: event.id });

      switch (event.type) {
        case 'invoice.payment_succeeded':
          await this.handlePaymentSucceeded(event.data.object);
          break;
        case 'invoice.payment_failed':
          await this.handlePaymentFailed(event.data.object);
          break;
        case 'customer.subscription.updated':
          await this.handleSubscriptionUpdated(event.data.object);
          break;
        case 'customer.subscription.deleted':
          await this.handleSubscriptionDeleted(event.data.object);
          break;
        case 'invoice.payment_action_required':
          await this.handlePaymentActionRequired(event.data.object);
          break;
        default:
          logger.info('Unhandled webhook event', { type: event.type });
      }

      return { success: true, processed: true };
    } catch (error) {
      logger.error('Error handling webhook:', error);
      throw error;
    }
  }

  /**
   * Get subscription usage
   * @param {string} subscriptionId - Subscription ID
   * @returns {Promise<Object>} Usage data
   */
  async getSubscriptionUsage(subscriptionId) {
    try {
      const subscription = await Subscription.findById(subscriptionId);
      if (!subscription) {
        throw new Error('Subscription not found');
      }

      return {
        success: true,
        usage: subscription.usage,
        limits: subscription.limits,
        percentages: subscription.usagePercentages,
        period: {
          start: subscription.currentPeriodStart,
          end: subscription.currentPeriodEnd
        }
      };
    } catch (error) {
      logger.error('Error getting subscription usage:', error);
      throw error;
    }
  }

  /**
   * Update subscription usage
   * @param {string} subscriptionId - Subscription ID
   * @param {string} resource - Resource type
   * @param {number} amount - Usage amount
   * @returns {Promise<Object>} Update result
   */
  async updateUsage(subscriptionId, resource, amount = 1) {
    try {
      const subscription = await Subscription.findById(subscriptionId);
      if (!subscription) {
        throw new Error('Subscription not found');
      }

      if (subscription.isLimitExceeded(resource)) {
        throw new Error(`Usage limit exceeded for ${resource}`);
      }

      subscription.incrementUsage(resource, amount);
      await subscription.save();

      return {
        success: true,
        usage: subscription.usage[resource],
        limit: subscription.limits[resource],
        remaining: subscription.getRemainingUsage(resource)
      };
    } catch (error) {
      logger.error('Error updating usage:', error);
      throw error;
    }
  }

  // Helper methods for webhook handling

  async handlePaymentSucceeded(invoice) {
    const subscription = await Subscription.findOne({
      stripeSubscriptionId: invoice.subscription
    });

    if (subscription) {
      subscription.status = 'active';
      await subscription.save();

      // Create payment record
      const paymentIntent = await stripe.paymentIntents.retrieve(invoice.payment_intent);
      await this.createPaymentRecord(paymentIntent, subscription);
    }
  }

  async handlePaymentFailed(invoice) {
    const subscription = await Subscription.findOne({
      stripeSubscriptionId: invoice.subscription
    });

    if (subscription) {
      subscription.status = 'past_due';
      await subscription.save();
    }
  }

  async handleSubscriptionUpdated(stripeSubscription) {
    const subscription = await Subscription.findOne({
      stripeSubscriptionId: stripeSubscription.id
    });

    if (subscription) {
      subscription.status = stripeSubscription.status;
      subscription.currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
      subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
      subscription.cancelAtPeriodEnd = stripeSubscription.cancel_at_period_end;
      
      if (stripeSubscription.canceled_at) {
        subscription.canceledAt = new Date(stripeSubscription.canceled_at * 1000);
      }

      subscription.addWebhookEvent('subscription.updated', stripeSubscription.id, stripeSubscription);
      await subscription.save();
    }
  }

  async handleSubscriptionDeleted(stripeSubscription) {
    const subscription = await Subscription.findOne({
      stripeSubscriptionId: stripeSubscription.id
    });

    if (subscription) {
      subscription.status = 'canceled';
      subscription.canceledAt = new Date();
      await subscription.save();
    }
  }

  async handlePaymentActionRequired(invoice) {
    // Handle 3D Secure or other payment actions
    logger.info('Payment action required', { invoiceId: invoice.id });
  }

  async createPaymentRecord(paymentIntent, subscription) {
    try {
      const existingPayment = await Payment.findOne({
        stripePaymentIntentId: paymentIntent.id
      });

      if (existingPayment) {
        existingPayment.updateStatus(paymentIntent.status);
        await existingPayment.save();
        return existingPayment;
      }

      const payment = new Payment({
        user: subscription.user,
        subscription: subscription._id,
        stripePaymentIntentId: paymentIntent.id,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
        status: paymentIntent.status,
        paymentMethod: this.extractPaymentMethodInfo(paymentIntent),
        description: paymentIntent.description,
        receiptUrl: paymentIntent.charges?.data[0]?.receipt_url,
        processedAt: paymentIntent.status === 'succeeded' ? new Date() : null,
        metadata: {
          plan: subscription.plan,
          interval: subscription.planDetails.interval,
          source: 'stripe'
        }
      });

      await payment.save();
      return payment;
    } catch (error) {
      logger.error('Error creating payment record:', error);
    }
  }

  extractPaymentMethodInfo(paymentIntent) {
    const charges = paymentIntent.charges?.data;
    if (!charges || charges.length === 0) return {};

    const charge = charges[0];
    const paymentMethod = charge.payment_method_details;

    if (paymentMethod?.card) {
      return {
        type: 'card',
        last4: paymentMethod.card.last4,
        brand: paymentMethod.card.brand,
        country: paymentMethod.card.country,
        funding: paymentMethod.card.funding
      };
    }

    return { type: 'unknown' };
  }

  /**
   * Get available plans
   * @returns {Object} Available subscription plans
   */
  getAvailablePlans() {
    return this.plans;
  }

  /**
   * Get revenue analytics
   * @param {Object} options - Analytics options
   * @returns {Promise<Object>} Revenue analytics
   */
  async getRevenueAnalytics(options = {}) {
    try {
      const { period = 30 } = options;

      const [generalStats, revenueByPlan, mrr, arr] = await Promise.all([
        Payment.getStatistics(period),
        Payment.getRevenueByPlan(period),
        Payment.calculateMRR(),
        Payment.calculateARR()
      ]);

      return {
        success: true,
        period,
        general: generalStats[0] || {},
        revenueByPlan,
        mrr: mrr[0]?.mrr || 0,
        arr: arr[0]?.arr || 0
      };
    } catch (error) {
      logger.error('Error getting revenue analytics:', error);
      throw error;
    }
  }
}

module.exports = new MonetizationService();