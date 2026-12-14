import { execSync } from 'node:child_process';

export default function setup() {
  const env = { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'file:./test.db' };
  execSync('npx prisma db push --skip-generate --force-reset', { cwd: process.cwd(), env, stdio: 'ignore' });
}
