import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { calculateEMILocal } from '../src/utils/financialClient.js';

function flattenKeys(obj, prefix = '') {
  return Object.entries(obj).flatMap(([key, val]) => {
    const next = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      return flattenKeys(val, next);
    }
    return [next];
  });
}

test('Client EMI helper matches ₹50,000 @ 12% for 12 months and 0% interest', () => {
  const std = calculateEMILocal({
    principal: 50000,
    annualRate: 12,
    tenureMonths: 12,
    processingFee: 0,
  });
  assert.equal(std.monthlyEmi, 4442);
  assert.equal(std.totalInterest, 3309);
  assert.equal(std.totalScheduledRepayments, 53309);

  const zero = calculateEMILocal({
    principal: 12000,
    annualRate: 0,
    tenureMonths: 6,
    processingFee: 0,
  });
  assert.equal(zero.monthlyEmi, 2000);
  assert.equal(zero.totalInterest, 0);

  assert.equal(
    calculateEMILocal({ principal: -500, annualRate: 12, tenureMonths: 12 }),
    null
  );
});

test('All 7 regional language translation files contain all English keys', () => {
  const i18nDir = path.resolve(import.meta.dirname, '../src/i18n');
  const en = JSON.parse(fs.readFileSync(path.join(i18nDir, 'en.json'), 'utf8'));
  const enKeys = flattenKeys(en);

  for (const lang of ['hi', 'mr', 'ta', 'te', 'bn', 'gu', 'kn']) {
    const data = JSON.parse(fs.readFileSync(path.join(i18nDir, `${lang}.json`), 'utf8'));
    const langKeys = new Set(flattenKeys(data));
    for (const key of enKeys) {
      assert.ok(langKeys.has(key), `Missing ${lang} key: ${key}`);
    }
  }
});
