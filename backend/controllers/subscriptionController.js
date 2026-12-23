'use strict';

const mongoose = require('mongoose');
const Subscription = require('../models/Subscription');
const User = require('../models/User');
const {
  normalizeCycle,
  nextRenewal,
  advancePastDate,
  monthlyEquivalent,
  daysUntil,
} = require('../utils/subscriptionMath');
const { sendReminderEmail, isEmailConfigured } = require('../utils/emailService');
const { parseChatText, parseWithGroq } = require('../utils/chatParse');

const STATUSES = ['active', 'paused', 'cancelled', 'trial'];
const ACTIVE_STATUSES = ['active', 'trial'];
const STRING_LIMITS = { name: 120, category: 60, notes: 2000, paymentMethod: 60, color: 32, website: 500 };

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function parseBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

function parseDate(value) {
  if (value === null || value === '') return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/**
 * Whitelist + validate client input. Only known fields survive, so
 * userId / _id / role style mass-assignment is impossible.
 * Returns { data, errors }.
 */
function parseInput(body, { partial = false } = {}) {
  const input = body && typeof body === 'object' ? body : {};
  const data = {};
  const errors = [];
  const has = (key) => Object.prototype.hasOwnProperty.call(input, key) && input[key] !== undefined;

  for (const field of ['name', 'category']) {
    if (has(field)) {
      const value = typeof input[field] === 'string' ? input[field].trim() : '';
      if (!value) errors.push(`${field === 'name' ? 'Name' : 'Category'} is required`);
      else if (value.length > STRING_LIMITS[field]) errors.push(`${field} is too long`);
      else data[field] = value;
    } else if (!partial) {
      errors.push(`${field === 'name' ? 'Name' : 'Category'} is required`);
    }
  }

  if (has('price')) {
    const price = Number(input.price);
    if (input.price === '' || input.price === null || !Number.isFinite(price) || price < 0) {
      errors.push('Price must be a number greater than or equal to 0');
    } else {
      data.price = price;
    }
  } else if (!partial) {
    errors.push('Price is required');
  }

  if (has('billingCycle')) {
    const cycle = normalizeCycle(input.billingCycle);
    if (!cycle) errors.push('Billing cycle must be Weekly, Monthly, Quarterly, Yearly, Custom or One-time');
    else data.billingCycle = cycle;
  }

  if (has('cycleDays')) {
    if (input.cycleDays === null || input.cycleDays === '') {
      data.cycleDays = undefined;
    } else {
      const days = Number(input.cycleDays);
      if (!Number.isInteger(days) || days < 1 || days > 3660) {
        errors.push('cycleDays must be a whole number between 1 and 3660');
      } else {
        data.cycleDays = days;
      }
    }
  }

  for (const field of ['startDate', 'nextBillingDate', 'trialEndsAt']) {
    if (has(field)) {
      const parsed = parseDate(input[field]);
      if (parsed === undefined) errors.push(`${field} must be a valid date`);
      else if (parsed === null && field === 'startDate') errors.push('startDate must be a valid date');
      else data[field] = parsed;
    }
  }

  if (has('status')) {
    const status = typeof input.status === 'string' ? input.status.trim().toLowerCase() : '';
    if (!STATUSES.includes(status)) {
      errors.push('Status must be active, paused, cancelled or trial');
    } else {
      data.status = status;
    }
  }

  // Legacy flags, only used to derive status when status itself is absent.
  let legacyStatus;
  if (has('isTrial')) {
    const v = parseBoolean(input.isTrial);
    if (v === undefined) errors.push('isTrial must be a boolean');
    else legacyStatus = v ? 'trial' : 'active';
  } else if (has('isActive')) {
    const v = parseBoolean(input.isActive);
    if (v === undefined) errors.push('isActive must be a boolean');
    else legacyStatus = v ? 'active' : 'paused';
  }
  if (!data.status && legacyStatus) data.status = legacyStatus;

  if (has('autoRenew')) {
    const v = parseBoolean(input.autoRenew);
    if (v === undefined) errors.push('autoRenew must be a boolean');
    else data.autoRenew = v;
  }

  if (has('currency')) {
    const currency = typeof input.currency === 'string' ? input.currency.trim().toUpperCase() : '';
    if (!/^[A-Z]{3}$/.test(currency)) errors.push('Currency must be a 3-letter code');
    else data.currency = currency;
  }

  if (has('reminderDays')) {
    const days = Number(input.reminderDays);
    if (!Number.isInteger(days) || days < 0 || days > 365) {
      errors.push('reminderDays must be a whole number between 0 and 365');
    } else {
      data.reminderDays = days;
    }
  }

  for (const field of ['notes', 'paymentMethod', 'color', 'website']) {
    if (has(field)) {
      if (input[field] === null) {
        data[field] = undefined;
      } else if (typeof input[field] !== 'string') {
        errors.push(`${field} must be text`);
      } else {
        const value = input[field].trim();
        if (value.length > STRING_LIMITS[field]) errors.push(`${field} is too long`);
        else data[field] = value || undefined;
      }
    }
  }

  if (data.website) {
    const candidate = /^https?:\/\//i.test(data.website) ? data.website : `https://${data.website}`;
    try {
      const url = new URL(candidate);
      if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) {
        errors.push('Website must be a valid URL');
      } else {
        data.website = url.href;
      }
    } catch {
      errors.push('Website must be a valid URL');
    }
  }

  return { data, errors };
}

function deriveStatus(doc) {
  if (doc.status && STATUSES.includes(doc.status)) return doc.status;
  if (doc.isTrial) return 'trial';
  if (doc.isActive === false) return 'paused';
  return 'active';
}

/** Normalise a stored doc (incl. legacy docs) for API responses. */
function serialize(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const status = deriveStatus(obj);
  const billingCycle = normalizeCycle(obj.billingCycle) || 'Monthly';
  return {
    ...obj,
    status,
    billingCycle,
    isActive: ACTIVE_STATUSES.includes(status),
    isTrial: status === 'trial',
    currency: obj.currency || 'INR',
    reminderDays: obj.reminderDays ?? 3,
    autoRenew: obj.autoRenew ?? true,
    daysUntil: obj.nextBillingDate ? daysUntil(obj.nextBillingDate) : null,
    monthlyEquivalent: round2(monthlyEquivalent(obj.price, billingCycle, obj.cycleDays)),
  };
}

const byNextBilling = (a, b) => {
  const da = a.nextBillingDate ? new Date(a.nextBillingDate).getTime() : Infinity;
  const db = b.nextBillingDate ? new Date(b.nextBillingDate).getTime() : Infinity;
  return da - db;
};

/**
 * Roll past renewal dates of active, auto-renewing subscriptions forward
 * to the next future cycle and persist the change. Mutates the given
 * plain objects so responses reflect the persisted values.
 */
async function advancePastRenewals(docs) {
  const writes = [];
  for (const doc of docs) {
    const status = deriveStatus(doc);
    if (!ACTIVE_STATUSES.includes(status) || doc.autoRenew === false || doc.billingCycle === 'One-time') continue;
    if (!doc.nextBillingDate || daysUntil(doc.nextBillingDate) >= 0) continue;
    const advanced = advancePastDate(doc.nextBillingDate, doc.billingCycle, new Date(), doc.cycleDays);
    if (advanced && advanced.getTime() !== new Date(doc.nextBillingDate).getTime()) {
      doc.nextBillingDate = advanced;
      writes.push(
        Subscription.updateOne({ _id: doc._id }, { $set: { nextBillingDate: advanced } }).catch(
          (e) => console.error('Failed to advance renewal date:', e.message)
        )
      );
    }
  }
  await Promise.all(writes);
  return docs;
}

async function fetchOwnSubscriptions(userId) {
  const docs = await Subscription.find({ userId }).lean();
  await advancePastRenewals(docs);
  return docs.map(serialize).sort(byNextBilling);
}

function validationError(res, errors) {
  return res.status(400).json({ message: errors[0], errors });
}

exports.list = async (req, res) => {
  try {
    return res.json(await fetchOwnSubscriptions(req.user.id));
  } catch (e) {
    console.error('List subscriptions error:', e);
    return res.status(500).json({ message: 'Failed to fetch subscriptions' });
  }
};

exports.getById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Subscription not found' });
    }
    const doc = await Subscription.findOne({ _id: req.params.id, userId: req.user.id }).lean();
    if (!doc) return res.status(404).json({ message: 'Subscription not found' });
    await advancePastRenewals([doc]);
    return res.json(serialize(doc));
  } catch (e) {
    console.error('Get subscription error:', e);
    return res.status(500).json({ message: 'Failed to fetch subscription' });
  }
};

exports.create = async (req, res) => {
  try {
    const { data, errors } = parseInput(req.body);
    const billingCycle = data.billingCycle || 'Monthly';
    if (billingCycle === 'Custom' && !data.cycleDays) {
      errors.push('cycleDays is required for a Custom billing cycle');
    }
    if (errors.length) return validationError(res, errors);

    const force = req.query.force === 'true' || (req.body && req.body.force === true);
    if (!force) {
      const duplicate = await Subscription.findOne({
        userId: req.user.id,
        name: { $regex: `^${escapeRegExp(data.name)}$`, $options: 'i' },
        status: { $ne: 'cancelled' },
      }).lean();
      if (duplicate) {
        return res.status(409).json({
          message: `A subscription named "${duplicate.name}" already exists`,
          code: 'DUPLICATE',
          duplicate: serialize(duplicate),
        });
      }
    }

    const startDate = data.startDate || new Date();
    let { nextBillingDate } = data;
    if (!nextBillingDate && billingCycle !== 'One-time') {
      nextBillingDate = nextRenewal(startDate, billingCycle, data.cycleDays);
    }
    if (billingCycle === 'One-time' && data.autoRenew === undefined) data.autoRenew = false;
    const status = data.status || 'active';
    if (
      nextBillingDate &&
      ACTIVE_STATUSES.includes(status) &&
      data.autoRenew !== false &&
      billingCycle !== 'One-time' &&
      daysUntil(nextBillingDate) < 0
    ) {
      nextBillingDate = advancePastDate(nextBillingDate, billingCycle, new Date(), data.cycleDays);
    }

    const doc = await Subscription.create({
      ...data,
      userId: req.user.id,
      billingCycle,
      startDate,
      nextBillingDate,
      status,
    });
    return res.status(201).json(serialize(doc));
  } catch (e) {
    console.error('Create subscription error:', e);
    if (e.name === 'ValidationError') {
      const errors = Object.values(e.errors).map((err) => err.message);
      return validationError(res, errors.length ? errors : ['Failed to create subscription']);
    }
    return res.status(400).json({ message: 'Failed to create subscription' });
  }
};

exports.update = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Subscription not found' });
    }
    const { data, errors } = parseInput(req.body, { partial: true });
    if (errors.length) return validationError(res, errors);
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    const doc = await Subscription.findOne({ _id: req.params.id, userId: req.user.id });
    if (!doc) return res.status(404).json({ message: 'Subscription not found' });

    const mergedCycle = data.billingCycle || doc.billingCycle;
    const mergedCycleDays = data.cycleDays !== undefined ? data.cycleDays : doc.cycleDays;
    if (mergedCycle === 'Custom' && !mergedCycleDays) {
      return validationError(res, ['cycleDays is required for a Custom billing cycle']);
    }

    Object.assign(doc, data);
    if (!doc.nextBillingDate && (data.startDate || data.billingCycle || data.cycleDays)) {
      doc.nextBillingDate = nextRenewal(doc.startDate || new Date(), mergedCycle, mergedCycleDays);
    }
    const status = deriveStatus(doc);
    if (
      doc.nextBillingDate &&
      ACTIVE_STATUSES.includes(status) &&
      doc.autoRenew !== false &&
      mergedCycle !== 'One-time' &&
      daysUntil(doc.nextBillingDate) < 0
    ) {
      doc.nextBillingDate = advancePastDate(
        doc.nextBillingDate,
        mergedCycle,
        new Date(),
        mergedCycleDays
      );
    }

    await doc.save();
    return res.json(serialize(doc));
  } catch (e) {
    console.error('Update subscription error:', e);
    if (e.name === 'ValidationError') {
      const errors = Object.values(e.errors).map((err) => err.message);
      return validationError(res, errors.length ? errors : ['Failed to update subscription']);
    }
    return res.status(400).json({ message: 'Failed to update subscription' });
  }
};

exports.remove = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Subscription not found' });
    }
    const doc = await Subscription.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!doc) return res.status(404).json({ message: 'Subscription not found' });
    return res.json({ success: true });
  } catch (e) {
    console.error('Delete subscription error:', e);
    return res.status(400).json({ message: 'Failed to delete subscription' });
  }
};

exports.analytics = async (req, res) => {
  try {
    const subs = await fetchOwnSubscriptions(req.user.id);
    const counts = { total: subs.length, active: 0, paused: 0, cancelled: 0, trial: 0 };
    for (const sub of subs) counts[sub.status] += 1;

    // Totals count subscriptions that are actually billing (active + trial).
    const billing = subs.filter((s) => ACTIVE_STATUSES.includes(s.status));
    const monthlyTotal = round2(
      billing.reduce((sum, s) => sum + monthlyEquivalent(s.price, s.billingCycle, s.cycleDays), 0)
    );

    const byCategoryMap = new Map();
    const byCurrencyMap = new Map();
    for (const sub of billing) {
      const monthly = monthlyEquivalent(sub.price, sub.billingCycle, sub.cycleDays);
      const cat = byCategoryMap.get(sub.category) || {
        category: sub.category,
        monthlyTotal: 0,
        yearlyTotal: 0,
        count: 0,
      };
      cat.monthlyTotal += monthly;
      cat.count += 1;
      byCategoryMap.set(sub.category, cat);

      const cur = byCurrencyMap.get(sub.currency) || {
        currency: sub.currency,
        monthlyTotal: 0,
        yearlyTotal: 0,
        count: 0,
      };
      cur.monthlyTotal += monthly;
      cur.count += 1;
      byCurrencyMap.set(sub.currency, cur);
    }
    const finish = (rows) =>
      rows
        .map((row) => ({
          ...row,
          monthlyTotal: round2(row.monthlyTotal),
          yearlyTotal: round2(row.monthlyTotal * 12),
        }))
        .sort((a, b) => b.monthlyTotal - a.monthlyTotal);
    const byCategory = finish([...byCategoryMap.values()]);
    const byCurrency = finish([...byCurrencyMap.values()]);

    const upcoming = billing.filter(
      (s) => s.daysUntil !== null && s.daysUntil >= 0 && s.daysUntil <= 30
    );

    return res.json({
      currency: byCurrency.length ? byCurrency[0].currency : 'INR',
      monthlyTotal,
      yearlyTotal: round2(monthlyTotal * 12),
      counts,
      byCategory,
      byCurrency,
      upcoming,
      upcomingCount: upcoming.length,
      upcomingTotal: round2(upcoming.reduce((sum, s) => sum + (Number(s.price) || 0), 0)),
      mostExpensive: billing.length
        ? [...billing].sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent)[0]
        : null,
    });
  } catch (e) {
    console.error('Subscription analytics error:', e);
    return res.status(500).json({ message: 'Failed to fetch analytics' });
  }
};

exports.upcoming = async (req, res) => {
  try {
    let days = 30;
    if (req.query.days !== undefined) {
      days = Number(req.query.days);
      if (!Number.isFinite(days) || days < 0) {
        return res.status(400).json({ message: 'days must be a non-negative number' });
      }
      days = Math.min(Math.floor(days), 365);
    }
    const subs = await fetchOwnSubscriptions(req.user.id);
    return res.json(
      subs.filter(
        (s) =>
          ACTIVE_STATUSES.includes(s.status) &&
          s.daysUntil !== null &&
          s.daysUntil >= 0 &&
          s.daysUntil <= days
      )
    );
  } catch (e) {
    console.error('Upcoming subscriptions error:', e);
    return res.status(500).json({ message: 'Failed to fetch upcoming subscriptions' });
  }
};

/**
 * POST /subscriptions/reminders/run
 * Emails the signed-in user about their own subscriptions renewing
 * within each subscription's reminderDays window. Safe no-op (200)
 * when email is not configured. De-duped per subscription per day.
 */
exports.runReminders = async (req, res) => {
  try {
    const subs = await fetchOwnSubscriptions(req.user.id);
    const due = subs.filter(
      (s) =>
        ACTIVE_STATUSES.includes(s.status) &&
        s.daysUntil !== null &&
        s.daysUntil >= 0 &&
        s.daysUntil <= (s.reminderDays ?? 3)
    );
    const dueSummary = due.map((s) => ({
      id: s._id,
      name: s.name,
      nextBillingDate: s.nextBillingDate,
      daysUntil: s.daysUntil,
    }));

    if (!isEmailConfigured()) {
      return res.json({
        message: 'Email not configured; no reminders sent',
        sent: 0,
        failed: 0,
        skipped: due.length,
        due: dueSummary,
      });
    }
    if (due.length === 0) {
      return res.json({ message: 'No subscriptions due for a reminder', sent: 0, failed: 0, skipped: 0, due: [] });
    }

    const user = await User.findById(req.user.id).select('email');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const today = new Date().toISOString().slice(0, 10);
    let sent = 0;
    let failed = 0;
    let skipped = 0;
    for (const sub of due) {
      const lastSent = sub.lastReminderSentAt
        ? new Date(sub.lastReminderSentAt).toISOString().slice(0, 10)
        : null;
      if (lastSent === today) {
        skipped += 1;
        continue;
      }
      const result = await sendReminderEmail(user.email, sub);
      if (result.success) {
        sent += 1;
        await Subscription.updateOne(
          { _id: sub._id, userId: req.user.id },
          { $set: { lastReminderSentAt: new Date() } }
        ).catch((e) => console.error('Failed to record reminder:', e.message));
      } else {
        failed += 1;
      }
    }

    return res.json({
      message: sent ? `Sent ${sent} reminder email${sent === 1 ? '' : 's'}` : 'No reminders sent',
      sent,
      failed,
      skipped,
      due: dueSummary,
    });
  } catch (e) {
    console.error('Run reminders error:', e);
    return res.status(500).json({ message: 'Failed to run reminders' });
  }
};

/**
 * POST /subscriptions/parse-chat { text }
 * Parses natural language into a DRAFT only — never saves. The client
 * shows a confirm card and creates via POST /subscriptions on confirm.
 * Rule-based always; Groq only if GROQ_API_KEY is set, with fallback.
 */
exports.parseChat = async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 500) {
    return res.status(400).json({ message: 'Tell me what to add, e.g. "Netflix 649 monthly".' });
  }
  const rules = parseChatText(text);
  // Only spend a Groq call when rules are unsure (missing amount/date).
  if (rules.missing.length && process.env.GROQ_API_KEY) {
    const ai = await parseWithGroq(text);
    if (ai) return res.json({ draft: ai });
  }
  return res.json({ draft: rules });
};
