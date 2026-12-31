import test from 'node:test'
import assert from 'node:assert/strict'
import { imprint } from '../src/foley.js'
import { tension } from '../src/score.js'
import { randomStream } from '../src/surfaces.js'

test('step samples are distinct, peak normalized and end in silence', () => {
  const renders = ['walk', 'run', 'creature'].map((type) => {
    const data = new Float32Array(23040)
    imprint(data, 48000, type, randomStream(345))
    assert.equal(Math.max(...data.map(Math.abs)), 1)
    assert.ok(data[0] === 0 && data.at(-1) === 0)
    return data
  })
  assert.notDeepEqual(renders[0], renders[1])
  assert.notDeepEqual(renders[1], renders[2])
})
test('score builds with proximity, recedes in a locker and peaks in chase', () => {
  assert.equal(tension(99, 'PATROL', false), 0)
  assert.ok(tension(3, 'SEARCH', false) > tension(12, 'PATROL', false))
  assert.ok(tension(3, 'SEARCH', true) < tension(3, 'SEARCH', false))
  assert.equal(tension(9, 'CHASE', false), 1)
})
