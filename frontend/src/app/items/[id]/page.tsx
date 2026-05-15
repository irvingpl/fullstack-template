// TODO: 이 페이지를 도메인 리소스 상세 페이지로 수정하세요
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Item } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function ItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [item, setItem] = useState<Item | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api.items.get(id)
      .then(setItem)
      .catch(() => toast.error('항목을 불러올 수 없습니다.'))
      .finally(() => setIsLoading(false));
  }, [id]);

  async function handleDelete() {
    if (!confirm('삭제하시겠습니까?')) return;
    try {
      await api.items.delete(id);
      toast.success('삭제되었습니다.');
      router.push('/');
    } catch (err: any) {
      toast.error(err.message);
    }
  }

  if (isLoading) return <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  if (!item) return <p className="text-center py-16">항목을 찾을 수 없습니다.</p>;

  const isAuthor = user?.id === item.author_id;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {item.image_url && (
        <div className="relative h-64 rounded-xl overflow-hidden">
          <Image src={item.image_url} alt={item.title} fill className="object-cover" />
        </div>
      )}

      <div className="flex items-start justify-between gap-4">
        <h1 className="text-3xl font-bold">{item.title}</h1>
        {isAuthor && (
          <div className="flex gap-2 shrink-0">
            <Link href={`/items/${id}/edit`}>
              <Button variant="outline" size="sm">수정</Button>
            </Link>
            <Button variant="destructive" size="sm" onClick={handleDelete}>삭제</Button>
          </div>
        )}
      </div>

      {item.description && <p className="text-muted-foreground">{item.description}</p>}
      <p className="text-sm text-muted-foreground">작성자: {item.author_name}</p>
    </div>
  );
}
