import { isAddress, getAddress } from 'ethers'
import { USDC_DECIMALS } from './config'

export interface PayRequest {
  to: string
  amount: string
  memo: string
  name: string
}

export type Route =
  | { kind: 'create' }
  | { kind: 'pay'; request: PayRequest }
  | { kind: 'broken'; reason: string }

// Accepts "12", "12.5", "0.000001". Rejects zero, negatives, more than
// 6 decimals (the token cannot represent them) and anything non-numeric.
export function isValidAmount(value: string): boolean {
  const v = value.trim()
  if (!/^\d+(\.\d+)?$/.test(v)) return false
  const [whole, frac = ''] = v.split('.')
  if (frac.length > USDC_DECIMALS) return false
  return Number(whole) > 0 || /[1-9]/.test(frac)
}

export function buildHash(r: PayRequest): string {
  const params = new URLSearchParams()
  params.set('to', getAddress(r.to.trim()))
  params.set('amount', r.amount.trim())
  if (r.memo.trim()) params.set('memo', r.memo.trim())
  if (r.name.trim()) params.set('name', r.name.trim())
  return `#/pay?${params.toString()}`
}

export function buildUrl(r: PayRequest): string {
  const { origin, pathname } = window.location
  return `${origin}${pathname}${buildHash(r)}`
}

export function parseHash(hash: string): Route {
  if (!hash.startsWith('#/pay')) return { kind: 'create' }

  const query = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : ''
  const params = new URLSearchParams(query)
  const to = params.get('to') ?? ''
  const amount = params.get('amount') ?? ''

  if (!isAddress(to)) {
    return { kind: 'broken', reason: 'The recipient address in this link is missing or invalid.' }
  }
  if (!isValidAmount(amount)) {
    return { kind: 'broken', reason: 'The amount in this link is missing or not a valid USDC value.' }
  }

  return {
    kind: 'pay',
    request: {
      to: getAddress(to),
      amount,
      memo: (params.get('memo') ?? '').slice(0, 140),
      name: (params.get('name') ?? '').slice(0, 60),
    },
  }
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}
