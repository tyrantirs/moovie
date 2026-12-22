import { readStorage, writeStorage } from './storage';

export interface MediaComment {
  id: string;
  parentId?: string;
  author: string;
  authorId?: string;
  text: string;
  episodeTag?: string;
  likes: number;
  replyCount?: number;
  likedByMe?: boolean;
  createdAt: string;
}

const KEY_PREFIX = 'lm:comments:';

function storageKey(mediaType: 'movie' | 'tv', mediaId: string | number): string {
  return `${KEY_PREFIX}${mediaType}:${String(mediaId)}`;
}

export function getComments(mediaType: 'movie' | 'tv', mediaId: string | number): MediaComment[] {
  return readStorage<MediaComment[]>(storageKey(mediaType, mediaId), []);
}

export function addComment(
  mediaType: 'movie' | 'tv',
  mediaId: string | number,
  input: {
    parentId?: string;
    author: string;
    authorId?: string;
    text: string;
    episodeTag?: string;
  }
): MediaComment[] {
  const existing = getComments(mediaType, mediaId);
  const nextItem: MediaComment = {
    id: `cmt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    parentId: input.parentId,
    author: input.author.trim() || 'Guest',
    authorId: input.authorId,
    text: input.text.trim(),
    episodeTag: input.episodeTag,
    likes: 0,
    replyCount: 0,
    likedByMe: false,
    createdAt: new Date().toISOString(),
  };
  const next = input.parentId
    ? [...existing.map((comment) => comment.id === input.parentId ? { ...comment, replyCount: (comment.replyCount || 0) + 1 } : comment), nextItem]
    : [nextItem, ...existing];
  writeStorage(storageKey(mediaType, mediaId), next);
  return next;
}

export function toggleCommentLike(
  mediaType: 'movie' | 'tv',
  mediaId: string | number,
  commentId: string
): MediaComment[] {
  const existing = getComments(mediaType, mediaId);
  const next = existing.map((c) => {
    if (c.id !== commentId) return c;
    const liked = !c.likedByMe;
    return {
      ...c,
      likedByMe: liked,
      likes: Math.max(0, c.likes + (liked ? 1 : -1)),
    };
  });
  writeStorage(storageKey(mediaType, mediaId), next);
  return next;
}

export function deleteComment(
  mediaType: 'movie' | 'tv',
  mediaId: string | number,
  commentId: string
): MediaComment[] {
  const existing = getComments(mediaType, mediaId);
  const toRemove = new Set<string>([commentId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of existing) {
      if (c.parentId && toRemove.has(c.parentId) && !toRemove.has(c.id)) {
        toRemove.add(c.id);
        changed = true;
      }
    }
  }
  const removedRoot = existing.find((comment) => comment.id === commentId);
  const next = existing
    .filter((comment) => !toRemove.has(comment.id))
    .map((comment) => comment.id === removedRoot?.parentId ? { ...comment, replyCount: Math.max(0, (comment.replyCount || 0) - 1) } : comment);
  writeStorage(storageKey(mediaType, mediaId), next);
  return next;
}
