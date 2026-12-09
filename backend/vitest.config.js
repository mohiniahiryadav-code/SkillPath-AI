import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/__tests__/**/*.test.js'],
    exclude: ['dist/**', 'node_modules/**'],
    hookTimeout: 60000,
    testTimeout: 60000,
    env: {
      MONGOMS_SYSTEM_BINARY: 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe',
      JWT_SECRET: 'test_jwt_secret_key'
    }
  }
});

