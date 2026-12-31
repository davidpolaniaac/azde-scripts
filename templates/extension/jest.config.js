const fs = require('node:fs')
const path = require('node:path')

const projects = []

if (fs.existsSync(path.join(__dirname, 'tasks'))) {
  projects.push({
    displayName: 'tasks',
    testEnvironment: 'node',
    testMatch: [
      '<rootDir>/tasks/**/tests/**/*.spec.ts',
      '<rootDir>/tasks/**/tests/**/*.test.ts',
    ],
    testPathIgnorePatterns: ['/node_modules/', '/dist/'],
    modulePathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/tasks/.*/dist/', '<rootDir>/websites/dist/'],
    transform: {
      '^.+\\.ts$': [
        'ts-jest',
        {
          tsconfig: {
            target: 'ES2022',
            module: 'commonjs',
            moduleResolution: 'node',
            esModuleInterop: true,
            strict: true,
            skipLibCheck: true,
            types: ['node', 'jest'],
          },
        },
      ],
    },
  })
}

const websitesDir = path.join(__dirname, 'websites')
if (fs.existsSync(websitesDir)) {
  let jsdomEnv = 'jsdom'
  try {
    jsdomEnv = require.resolve('jest-environment-jsdom', { paths: [websitesDir, __dirname] })
  } catch {
    // Fallback to default resolution if installed at root
  }

  projects.push({
    displayName: 'websites',
    testEnvironment: jsdomEnv,
    testMatch: [
      '<rootDir>/websites/tests/**/*.spec.{ts,tsx}',
      '<rootDir>/websites/tests/**/*.test.{ts,tsx}',
    ],
    testPathIgnorePatterns: ['/node_modules/', '/dist/'],
    modulePathIgnorePatterns: ['<rootDir>/dist/', '<rootDir>/tasks/.*/dist/', '<rootDir>/websites/dist/'],
    transform: {
      '^.+\\.(ts|tsx|js|jsx)$': [
        'ts-jest',
        {
          diagnostics: false,
          tsconfig: {
            target: 'ES2020',
            module: 'commonjs',
            moduleResolution: 'node',
            jsx: 'react',
            allowJs: true,
            esModuleInterop: true,
            strict: true,
            skipLibCheck: true,
            types: ['node', 'jest', 'react'],
          },
        },
      ],
    },
    transformIgnorePatterns: [
      'node_modules/(?!(azure-devops-ui|azure-devops-extension-sdk)/)',
    ],
    moduleNameMapper: {
      '\\.(jpg|jpeg|png|gif|eot|otf|webp|svg|ttf|woff|woff2|mp4|webm|wav|mp3|m4a|aac|oga)$':
        '<rootDir>/websites/src/__mocks__/fileMock.js',
      '\\.(css|less|scss)$': '<rootDir>/websites/src/__mocks__/styleMock.js',
    },
  })
}

module.exports = {
  projects,
  coverageProvider: 'v8',
  collectCoverageFrom: [
    'tasks/**/src/**/*.ts',
    'websites/src/**/*.{ts,tsx}',
    '!**/node_modules/**',
    '!**/dist/**',
    '!**/__mocks__/**',
  ],
  coverageDirectory: '<rootDir>/coverage/',
  coverageReporters: ['html', 'json', 'lcov', 'text', 'clover', 'cobertura'],
  reporters: [
    'default',
    [
      'jest-sonar',
      {
        outputDirectory: 'coverage',
        outputName: 'sonar-report.xml',
        reportedFilePath: 'relative',
      },
    ],
  ],
}
