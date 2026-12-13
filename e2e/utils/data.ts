/** Test data: types + small factories. `interface` describes the SHAPE of an object; it vanishes at runtime. */

export interface Credentials {
  email: string;
  password: string;
}

export interface Address {
  name: string;
  country: string;
  mobile: string;
  zip: string;
  street: string;
  city: string;
  state: string;
}

export interface Card {
  name: string;
  number: string;
  expiryMonth: string;
  expiryYear: string;
}

export const uniqueEmail = (prefix = 'dast'): string =>
  `${prefix}.${Date.now()}.${Math.floor(Math.random() * 1e4)}@juice-sh.op`;

/** Factory with overrides: `buildAddress({ city: 'Pune' })`. Partial<T> = every field optional. */
export function buildAddress(overrides: Partial<Address> = {}): Address {
  return {
    name: 'DAST Tester',
    country: 'India',
    mobile: '9876543210',
    zip: '560001',
    street: '1 Test Street',
    city: 'Bengaluru',
    state: 'Karnataka',
    ...overrides,
  };
}

export function buildCard(overrides: Partial<Card> = {}): Card {
  return { name: 'DAST Tester', number: '4111111111111111', expiryMonth: '12', expiryYear: '2090', ...overrides };
}

/** Juice Shop's captcha is a small arithmetic expression such as "1+9-6" */
export function solveCaptcha(expr: string): string {
  const e = expr.trim();
  if (!/^[\d+\-*]+$/.test(e)) throw new Error(`unexpected captcha: ${e}`);
  return String(Function(`"use strict"; return (${e});`)());
}

/** Reads a required env var or fails loudly (instead of the `process.env.X!` lie). */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env var ${name}; copy .env.example to .env and fill it in`);
  return value;
}
