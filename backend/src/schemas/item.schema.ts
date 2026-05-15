import { z } from 'zod';

// TODO: 도메인에 맞게 스키마를 수정하세요
export const createItemSchema = z.object({
  title: z.string().min(1, '제목을 입력하세요.').max(100),
  description: z.string().max(500).optional(),
  image_url: z.string().url().optional(),
});

export const updateItemSchema = createItemSchema.partial();
