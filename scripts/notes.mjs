// Lab 02: safe filesystem CRUD using built-in Node modules.
import { mkdir, writeFile, readFile, appendFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, '.data', 'cli-notes');
const [command, name, ...parts] = process.argv.slice(2);
if (
  !['create', 'view', 'append', 'delete'].includes(command) ||
  !name ||
  !/^[-a-zA-Z0-9_]{1,80}$/.test(name)
) {
  console.error('Usage: npm run notes -- <create|view|append|delete> <safe-name> [content]');
  process.exit(1);
}
await mkdir(dir, { recursive: true });
const file = path.join(dir, `${name}.txt`);
const content = parts.join(' ');
try {
  switch (command) {
    case 'create':
      await writeFile(file, content + '\n', { encoding: 'utf8', flag: 'wx' });
      console.log('Note created.');
      break;
    case 'view':
      console.log(await readFile(file, 'utf8'));
      break;
    case 'append':
      await readFile(file, 'utf8');
      await appendFile(file, content + '\n', { encoding: 'utf8', flag: 'a' });
      console.log('Note appended.');
      break;
    case 'delete':
      await unlink(file);
      console.log('Note deleted.');
  }
} catch (error) {
  console.error(
    error.code === 'EEXIST'
      ? 'That note already exists.'
      : error.code === 'ENOENT'
        ? 'Note not found.'
        : error.message,
  );
  process.exitCode = 1;
}
