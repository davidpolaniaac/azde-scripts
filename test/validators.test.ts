import { describe, expect, it } from 'vitest'
import { CliError } from '../src/core/errors.js'
import {
  assertValid,
  validateId,
  validateName,
  validateNotEmpty,
} from '../src/scaffolder/validators.js'

describe('scaffolder validators', () => {
  describe('validateNotEmpty', () => {
    it('accepts non-empty strings', () => {
      expect(validateNotEmpty('hello')).toBeUndefined()
      expect(validateNotEmpty('  hello  ')).toBeUndefined()
    })

    it('rejects empty or whitespace strings', () => {
      expect(validateNotEmpty('')).toBe('Cannot be left empty')
      expect(validateNotEmpty('   ')).toBe('Cannot be left empty')
      expect(validateNotEmpty(undefined)).toBe('Cannot be left empty')
    })
  })

  describe('validateName', () => {
    it('accepts alphanumeric names with underscores and single spaces', () => {
      expect(validateName('Example task')).toBeUndefined()
      expect(validateName('My_Task 2')).toBeUndefined()
    })

    it('rejects empty names or invalid characters', () => {
      expect(validateName('')).toBe('Cannot be left empty')
      expect(validateName('bad-name!')).toBeDefined()
      expect(validateName('double  space')).toBeDefined()
    })
  })

  describe('validateId', () => {
    it('accepts lowercase kebab-case IDs', () => {
      expect(validateId('my-extension-id')).toBeUndefined()
      expect(validateId('task1')).toBeUndefined()
      expect(validateId('my-task-v2')).toBeUndefined()
    })

    it('rejects uppercase, spaces, leading dashes or special chars', () => {
      expect(validateId('')).toBe('Cannot be left empty')
      expect(validateId('MyExtension')).toBeDefined()
      expect(validateId('my extension')).toBeDefined()
      expect(validateId('-leading')).toBeDefined()
      expect(validateId('trailing-')).toBeDefined()
      expect(validateId('my_task')).toBeDefined()
    })
  })

  describe('assertValid', () => {
    it('returns trimmed valid value', () => {
      expect(assertValid('  hello  ', validateNotEmpty, 'field')).toBe('hello')
    })

    it('throws CliError for invalid value', () => {
      expect(() => assertValid('Bad ID', validateId, 'extension ID')).toThrow(CliError)
    })
  })
})
