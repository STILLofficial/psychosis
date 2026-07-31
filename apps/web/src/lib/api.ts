const BASE = (import.meta.env.VITE_API_BASE ?? 'http://localhost:8080').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: init.body ? { 'Content-Type': 'application/json', ...init.headers } : init.headers,
    ...init,
  });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new ApiError(res.status, data?.error ?? '요청을 처리하지 못했습니다.', data?.details);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export type DiaryCard = {
  id: string;
  excerpt: string;
  nickname: string;
  category: string | null;
  imageUrl: string | null;
  youtubeId: string | null;
  likeCount: number;
  commentCount: number;
  createdAt: string;
};

export type DiaryComment = {
  id: string;
  nickname: string;
  content: string;
  parentId: string | null;
  createdAt: string;
};

export type DiaryDetail = {
  id: string;
  content: string;
  nickname: string;
  category: string | null;
  aiComment: string | null;
  imageUrl: string | null;
  youtubeId: string | null;
  likeCount: number;
  createdAt: string;
  comments: DiaryComment[];
  liked: boolean;
  bookmarked: boolean;
};

export type ArchiveItem = {
  id: string;
  archiveType: 'TIMELINE' | 'GALLERY' | 'VIDEO';
  title: string;
  content: string | null;
  date: string | null;
  person: 'JUEUN' | 'MOM' | null;
  imageUrl: string | null;
  youtubeId: string | null;
};

export type CrewMember = {
  id: string;
  name: string;
  role: string;
  bio: string | null;
  imageUrl: string | null;
};

export type MoviePayload = {
  info: {
    logline: string | null;
    directorNote: string | null;
    synopsis: string | null;
    posterUrl: string | null;
    trailerId: string | null;
  } | null;
  characters: { id: string; name: string; description: string | null; imageUrl: string | null }[];
};

export async function uploadImage(file: File, folder: 'diary' | 'archive' | 'crew' | 'movie' = 'diary') {
  const { uploadUrl, key, publicUrl } = await api.post<{
    uploadUrl: string;
    key: string;
    publicUrl: string;
  }>('/api/uploads/presign', { contentType: file.type, size: file.size, folder });

  const res = await fetch(uploadUrl, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': file.type },
  });
  if (!res.ok) throw new ApiError(res.status, '이미지 업로드에 실패했어요.');

  return { key, url: publicUrl };
}

export async function compressImage(file: File, maxEdge = 1600, quality = 0.82): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', quality));
  if (!blob) return file;

  return new File([blob], file.name.replace(/\.\w+$/, '.webp'), { type: 'image/webp' });
}
