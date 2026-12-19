import { Router } from 'express';
import { z } from 'zod';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { NoteModel } from '../models.js';
import { requireAuth } from '../middleware.js';
import { assertFound, getId } from '../utils.js';
import { config } from '../config.js';
const router = Router();
router.use(requireAuth);
const input = z
  .object({
    title: z.string().trim().min(1).max(120),
    content: z.string().max(10000).default(''),
    completed: z.boolean().default(false),
  })
  .strict();
router.get('/', async (req, res) =>
  res.json({ data: await NoteModel.find({ user: req.user!.id }).sort({ updatedAt: -1 }) }),
);
router.get('/export', async (req, res) => {
  const notes = await NoteModel.find({ user: req.user!.id }).sort({ updatedAt: -1 });
  const text = notes
    .map((n) => `${n.completed ? '[x]' : '[ ]'} ${n.title}\n${n.content}\n`)
    .join('\n---\n\n');
  const dir = path.join(config.data, 'exports');
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${req.user!.id}-${randomUUID()}.txt`);
  await writeFile(file, text, 'utf8');
  const saved = await readFile(file, 'utf8');
  res
    .set({
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': 'attachment; filename="campuscart-study-notes.txt"',
    })
    .send(saved);
});
router.post('/', async (req, res) =>
  res
    .status(201)
    .json({ data: await NoteModel.create({ ...input.parse(req.body), user: req.user!.id }) }),
);
router.patch('/:id', async (req, res) => {
  const data = await NoteModel.findOneAndUpdate(
    { _id: getId(req.params.id), user: req.user!.id },
    { $set: input.partial().parse(req.body) },
    { returnDocument: 'after', runValidators: true },
  );
  assertFound(data, 'Note not found');
  res.json({ data });
});
router.delete('/:id', async (req, res) => {
  const data = await NoteModel.findOneAndDelete({ _id: getId(req.params.id), user: req.user!.id });
  assertFound(data, 'Note not found');
  res.json({ data: { message: 'Note deleted' } });
});
export default router;
