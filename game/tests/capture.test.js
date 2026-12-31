import test from 'node:test'
import assert from 'node:assert/strict'
import { attackCurve } from '../src/capture.js'
import { config } from '../src/config.js'
test('capture lunges, holds and settles without residual camera shake', () => {
  const { impact, hold, duration } = config.scare
  assert.equal(attackCurve(0).amount, 0)
  assert.equal(attackCurve(impact).amount, 1)
  assert.equal(attackCurve(hold).amount, 1)
  assert.ok(attackCurve(impact).kick > 0)
  assert.ok(attackCurve(duration).amount < 0.2)
  assert.equal(attackCurve(duration).kick, 0)
})
