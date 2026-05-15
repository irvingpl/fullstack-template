export interface User {
  id: string;
  email: string;
  username: string;
  bio?: string;
  avatar_url?: string;
  created_at: string;
}

// TODO: 도메인 타입을 여기에 추가하세요
export interface Item {
  id: string;
  title: string;
  description?: string;
  image_url?: string;
  author_id: string;
  author_name: string;
  created_at: string;
  updated_at: string;
}
