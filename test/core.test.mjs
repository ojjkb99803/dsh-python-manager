import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { test } from 'node:test'
import { join } from 'node:path'
import { ensureShimFiles, isInside, normalizeKey, samePath } from '../lib/core.js'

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

test('ensureShimFiles writes POSIX shims on every platform', () => {
  const dir = mkdtempSync(join(tmpdir(), 'python-env-manager-shim-'))
  try {
    ensureShimFiles(dir, 'C:\\Python\\python.exe')
    for (const name of ['python', 'python3', 'pip', 'pip3']) {
      assert.equal(existsSync(join(dir, name)), true)
      assert.ok(readFileSync(join(dir, name), 'utf8').startsWith('#!/bin/sh\n'))
    }
    if (process.platform === 'win32') {
      for (const name of ['python.cmd', 'python3.cmd', 'pip.cmd', 'pip3.cmd']) {
        assert.equal(existsSync(join(dir, name)), true)
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
