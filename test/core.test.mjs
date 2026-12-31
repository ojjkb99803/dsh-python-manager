import assert from 'node:assert/strict'
import { test } from 'node:test'
import { join } from 'node:path'
import { isInside, normalizeKey, samePath } from '../lib/core.js'

test('missing paths are rejected instead of reaching path.resolve', () => {
  assert.equal(normalizeKey(undefined), '')
  assert.equal(normalizeKey(null), '')
  assert.equal(normalizeKey(''), '')
  assert.equal(samePath(undefined, undefined), false)
  assert.equal(samePath('', ''), false)
  assert.equal(isInside(undefined, process.cwd()), false)
  assert.equal(isInside(process.cwd(), undefined), false)
})

test('samePath compares normalized directories', () => {
  assert.equal(samePath(process.cwd(), process.cwd()), true)
  assert.equal(samePath(process.cwd(), join(process.cwd(), 'child')), false)
})

test('isInside accepts strict descendants only', () => {
  const root = process.cwd()
  const child = join(root, 'test', 'fixtures')
  assert.equal(isInside(child, root), true)
  assert.equal(isInside(root, root), false)
  assert.equal(isInside(join(root, '..', 'outside'), root), false)
})
