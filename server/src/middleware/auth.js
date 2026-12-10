import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { isDbConnected } from '../config/db.js';
import { User } from '../models/User.js';
import { demoStore } from '../services/demoStore.js';

export const COOKIE_NAME = 'herrise_token';

function isSecureRequest(req) {
  if (!req) return env.nodeEnv === 'production' && Boolean(process.env.VERCEL);
  return Boolean(
    req.secure ||
      req.headers?.['x-forwarded-proto'] === 'https' ||
      process.env.VERCEL
  );
}

export function signAuthToken(user, profileSnapshot = null) {
  const payload = {
    sub: String(user._id || user.id),
    role: user.role,
    name: user.name,
    email: user.email,
    preferredLanguage: user.preferredLanguage || 'en',
    onboardingCompleted: Boolean(user.onboardingCompleted),
    aiExternalConsent: Boolean(user.aiExternalConsent),
    isDemoAccount: Boolean(user.isDemoAccount),
  };
  if (profileSnapshot) {
    payload.profileSnapshot = {
      displayName: profileSnapshot.displayName,
      businessName: profileSnapshot.businessName,
      category: profileSnapshot.category,
      city: profileSnapshot.city,
      state: profileSnapshot.state,
      operatingPeriodMonths: profileSnapshot.operatingPeriodMonths,
      approxMonthlySales: profileSnapshot.approxMonthlySales,
      approxMonthlyExpenses: profileSnapshot.approxMonthlyExpenses,
    };
  }
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

export function setAuthCookie(res, token, req = null) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureRequest(req),
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res, req = null) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureRequest(req),
    path: '/',
  });
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const payload = jwt.verify(token, env.jwtSecret);
    let user = null;

    if (isDbConnected()) {
      user = await User.findById(payload.sub).lean();
    } else {
      await demoStore.ensureSeeded();
      user =
        demoStore.findUserById(payload.sub) ||
        demoStore.rehydrateUserFromToken(payload);
    }

    if (!user) {
      return res.status(401).json({ error: 'Session expired or user not found.' });
    }

    req.user = {
      id: String(user._id || user.id),
      name: user.name,
      email: user.email,
      role: user.role,
      preferredLanguage: user.preferredLanguage || 'en',
      onboardingCompleted: Boolean(user.onboardingCompleted),
      aiExternalConsent: Boolean(user.aiExternalConsent),
      isDemoAccount: Boolean(user.isDemoAccount),
    };

    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    return next();
  };
}
