process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'file:./test.db';
process.env.JWT_SECRET = 'test-jwt-secret-0123456789abcdef0123456789abcdef';
process.env.APP_ENCRYPTION_KEY = 'a'.repeat(64);
process.env.APP_URL = 'http://localhost:5173';
process.env.CHROME_PATH = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
