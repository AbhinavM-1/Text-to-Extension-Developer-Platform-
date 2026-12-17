import { Subscription } from '../models/Subscription.js';

export const FREE_DAILY_GENERATION_LIMIT = 5;
export const PAID_MONTHLY_GENERATION_LIMITS = { pro: 100, premium: 500 };

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function monthKey() {
  return new Date().toISOString().slice(0, 7);
}

function getActivePlan(subscription) {
  if (!subscription || subscription.status !== 'active') return 'free';
  if (subscription.plan === 'free') return 'free';
  if (!subscription.renewsAt || subscription.renewsAt <= new Date()) return 'free';
  return subscription.plan;
}

export async function enforceGenerationQuota(req, res, next) {
  const subscription = req.subscription || await Subscription.findOne({ user: req.user._id });
  const plan = getActivePlan(subscription);
  if (plan === 'pro' || plan === 'premium') {
    const period = monthKey();
    if (req.user.billingUsage.period !== period) req.user.billingUsage = { period, count: 0 };
    const limit = PAID_MONTHLY_GENERATION_LIMITS[plan];
    if (req.user.billingUsage.count >= limit) {
      return res.status(402).json({ message: `${plan[0].toUpperCase()}${plan.slice(1)} plan monthly limit reached: ${limit} extensions` });
    }
    return next();
  }

  const key = todayKey();
  if (req.user.generationUsage.date !== key) {
    req.user.generationUsage = { date: key, count: 0 };
  }

  if (req.user.generationUsage.count >= FREE_DAILY_GENERATION_LIMIT) {
    return res.status(402).json({ message: `Free plan limit reached: ${FREE_DAILY_GENERATION_LIMIT} extensions per day` });
  }

  next();
}

export async function recordSuccessfulGeneration(req) {
  const subscription = req.subscription || await Subscription.findOne({ user: req.user._id });
  const plan = getActivePlan(subscription);
  if (plan === 'pro' || plan === 'premium') {
    const period = monthKey();
    if (req.user.billingUsage.period !== period) req.user.billingUsage = { period, count: 0 };
    req.user.billingUsage.count += 1;
    await req.user.save();
    return;
  }

  const key = todayKey();
  if (req.user.generationUsage.date !== key) {
    req.user.generationUsage = { date: key, count: 0 };
  }

  req.user.generationUsage.count += 1;
  await req.user.save();
}

export function requirePremiumForApiExtensions(req, res, next) {
  const wantsApiExtension = /\b(api|fetch|oauth|webhook|external service|openai|stripe)\b/i.test(req.body.prompt || req.body.editPrompt || '');
  if (!wantsApiExtension) return next();
  if (getActivePlan(req.subscription) === 'premium') return next();
  res.status(402).json({ message: 'Premium plan required for API-call extensions' });
}
