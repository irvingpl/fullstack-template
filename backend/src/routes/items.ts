// TODO: 이 파일을 도메인 리소스에 맞게 수정하세요.
// 예: recipes.ts, posts.ts, products.ts 등으로 이름을 변경하고
//     DB 테이블과 스키마를 도메인에 맞게 교체하세요.

import { Router, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../models/db';
import { authenticate, optionalAuth, AuthRequest } from '../middleware/auth';
import { upload, getImageUrl } from '../services/storage';
import { validate } from '../middleware/validate';
import { createItemSchema, updateItemSchema } from '../schemas/item.schema';

const router = Router();

// GET /api/items
router.get('/', optionalAuth, (req: AuthRequest, res: Response): void => {
  const { page = '1', limit = '20' } = req.query as Record<string, string>;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const total = (db.prepare('SELECT COUNT(*) as count FROM items').get() as any).count;
  const items = db.prepare(
    'SELECT i.*, u.username as author_name FROM items i JOIN users u ON i.author_id = u.id ORDER BY i.created_at DESC LIMIT ? OFFSET ?'
  ).all(parseInt(limit), offset);

  res.json({ items, total, page: parseInt(page), limit: parseInt(limit) });
});

// GET /api/items/:id
router.get('/:id', optionalAuth, (req: AuthRequest, res: Response): void => {
  const item = db.prepare(
    'SELECT i.*, u.username as author_name FROM items i JOIN users u ON i.author_id = u.id WHERE i.id = ?'
  ).get(req.params.id);

  if (!item) { res.status(404).json({ message: '아이템을 찾을 수 없습니다.' }); return; }
  res.json(item);
});

// POST /api/items
router.post('/', authenticate, upload.single('image'), validate(createItemSchema), (req: AuthRequest, res: Response): void => {
  const { title, description } = req.body;
  const id = uuidv4();
  const imageUrl = req.file ? getImageUrl(req.file) : null;

  db.prepare('INSERT INTO items (id, title, description, image_url, author_id) VALUES (?, ?, ?, ?, ?)')
    .run(id, title, description, imageUrl, req.user!.userId);

  res.status(201).json(db.prepare('SELECT * FROM items WHERE id = ?').get(id));
});

// PATCH /api/items/:id
router.patch('/:id', authenticate, upload.single('image'), validate(updateItemSchema), (req: AuthRequest, res: Response): void => {
  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id) as any;
  if (!item) { res.status(404).json({ message: '아이템을 찾을 수 없습니다.' }); return; }
  if (item.author_id !== req.user!.userId) { res.status(403).json({ message: '수정 권한이 없습니다.' }); return; }

  const { title, description } = req.body;
  const imageUrl = req.file ? getImageUrl(req.file) : item.image_url;

  db.prepare('UPDATE items SET title = COALESCE(?, title), description = COALESCE(?, description), image_url = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .run(title, description, imageUrl, req.params.id);

  res.json(db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id));
});

// DELETE /api/items/:id
router.delete('/:id', authenticate, (req: AuthRequest, res: Response): void => {
  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(req.params.id) as any;
  if (!item) { res.status(404).json({ message: '아이템을 찾을 수 없습니다.' }); return; }
  if (item.author_id !== req.user!.userId) { res.status(403).json({ message: '삭제 권한이 없습니다.' }); return; }

  db.prepare('DELETE FROM items WHERE id = ?').run(req.params.id);
  res.status(204).send();
});

export default router;
