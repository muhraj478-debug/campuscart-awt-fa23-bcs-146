import { access, readFile, writeFile, mkdir } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  await access(path.join(root, '.env'));
  console.log('Existing .env preserved.');
} catch {
  const template = await readFile(path.join(root, '.env.example'), 'utf8');
  await writeFile(
    path.join(root, '.env'),
    template.replace(
      'JWT_SECRET=GENERATED_BY_SETUP',
      `JWT_SECRET=${randomBytes(48).toString('hex')}`,
    ),
    { mode: 0o600, flag: 'wx' },
  );
  console.log('Created private .env with random JWT secret.');
}
await mkdir(path.join(root, '.data'), { recursive: true });
console.log('Setup complete. Run npm run dev, then open http://localhost:3100');
