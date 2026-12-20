'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/primitives';
import { useAuth } from '@/context/AuthContext';
import {
  addComment,
  deleteComment,
  getComments,
  toggleCommentLike,
  type MediaComment,
} from '@/lib/comments';
import { apiRequest } from '@/lib/apiClient';

interface CommentsSectionProps {
  mediaId: string | number;
  mediaType: 'movie' | 'tv';
  season?: number;
  episode?: number;
}

function formatAge(iso: string): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.max(0, Math.floor(diffMs / 60000));
    if (mins < 1) return 'now';
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d`;
    return `${Math.floor(days / 30)}mo`;
  } catch {
    return '';
  }
}

export function CommentsSection({
  mediaId,
  mediaType,
  season,
  episode,
}: CommentsSectionProps) {
  const { user } = useAuth();
  const [comments, setComments] = useState<MediaComment[]>([]);
  const [text, setText] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sortMode, setSortMode] = useState<'top' | 'new'>('top');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setComments(getComments(mediaType, mediaId));
    let cancelled = false;
    apiRequest<{ comments: MediaComment[] }>(`/api/comments/${mediaType}/${mediaId}`)
      .then((res) => {
        if (!cancelled && Array.isArray(res.comments)) setComments(res.comments);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [mediaType, mediaId]);

  const episodeTag =
    mediaType === 'tv' && season && episode
      ? `S${season} E${String(episode).padStart(2, '0')}`
      : undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setText('');
    try {
      const res = await apiRequest<{ comments: MediaComment[] }>(
        `/api/comments/${mediaType}/${mediaId}`,
        {
          method: 'POST',
          body: JSON.stringify({
            author: user?.name || 'Guest',
            authorId: user?.id,
            text: trimmed,
            episodeTag,
          }),
        }
      );
      setComments(res.comments);
    } catch {
      setComments(
        addComment(mediaType, mediaId, {
          author: user?.name || 'Guest',
          authorId: user?.id,
          text: trimmed,
          episodeTag,
        })
      );
    }
  };

  const handleReplySubmit = async (parentId: string, e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;
    setReplyText('');
    setReplyingTo(null);
    try {
      const res = await apiRequest<{ comments: MediaComment[] }>(
        `/api/comments/${mediaType}/${mediaId}`,
        {
          method: 'POST',
          body: JSON.stringify({
            parentId,
            author: user?.name || 'Guest',
            authorId: user?.id,
            text: trimmed,
            episodeTag,
          }),
        }
      );
      setComments(res.comments);
    } catch {
      setComments(
        addComment(mediaType, mediaId, {
          parentId,
          author: user?.name || 'Guest',
          authorId: user?.id,
          text: trimmed,
          episodeTag,
        })
      );
    }
  };

  const { roots, childrenMap } = useMemo(() => {
    const map = new Map<string, MediaComment[]>();
    const rootList: MediaComment[] = [];
    for (const c of comments) {
      if (c.parentId) {
        const list = map.get(c.parentId) || [];
        list.push(c);
        map.set(c.parentId, list);
      } else {
        rootList.push(c);
      }
    }
    const sortByMode = (items: MediaComment[]) => [...items].sort((a, b) => {
      if (sortMode === 'top' && b.likes !== a.likes) return b.likes - a.likes;
      return b.createdAt.localeCompare(a.createdAt);
    });
    for (const [id, replies] of map) map.set(id, sortByMode(replies));
    return { roots: sortByMode(rootList), childrenMap: map };
  }, [comments, sortMode]);

  const renderNode = (c: MediaComment, depth: number) => {
    const replies = childrenMap.get(c.id) || [];
    const canDelete = Boolean(user?.id && c.authorId === user.id);
    const isReplying = replyingTo === c.id;
    const isCollapsed = collapsedIds.has(c.id);

    return (
      <div
        key={c.id}
        className={`cmt-node ${depth > 0 ? 'cmt-node--reply' : ''}`}
      >
        <div className="cmt-row">
          <div className="cmt-votes" aria-label={`${c.likes} upvotes`}>
            <button
              type="button"
              className={`cmt-vote ${c.likedByMe ? 'is-upvoted' : ''}`}
              aria-label={c.likedByMe ? 'Remove upvote' : 'Upvote comment'}
              aria-pressed={Boolean(c.likedByMe)}
              onClick={async () => {
                try {
                  const res = await apiRequest<{ comments: MediaComment[] }>(
                    `/api/comments/${mediaType}/${mediaId}/${c.id}/like`,
                    { method: 'POST' }
                  );
                  setComments(res.comments);
                } catch {
                  setComments(toggleCommentLike(mediaType, mediaId, c.id));
                }
              }}
            >
              ▲
            </button>
            <span className="cmt-vote__score">{c.likes}</span>
          </div>

          <div className="cmt-content">
            <div className="cmt-bubble__head">
              {replies.length > 0 && (
                <button
                  type="button"
                  className="cmt-collapse"
                  aria-label={isCollapsed ? 'Expand thread' : 'Collapse thread'}
                  aria-expanded={!isCollapsed}
                  onClick={() => setCollapsedIds((current) => {
                    const next = new Set(current);
                    if (next.has(c.id)) next.delete(c.id);
                    else next.add(c.id);
                    return next;
                  })}
                >
                  {isCollapsed ? '+' : '−'}
                </button>
              )}
              <span className="cmt-bubble__author">{c.author}</span>
              <span className="cmt-age">{formatAge(c.createdAt)}</span>
              {c.episodeTag && <span className="cmt-bubble__ep">{c.episodeTag}</span>}
            </div>
            {!isCollapsed && <p className="cmt-bubble__text">{c.text}</p>}

            {!isCollapsed && <div className="cmt-actions">
              <button
                type="button"
                className="cmt-action"
                onClick={() => {
                  setReplyingTo(isReplying ? null : c.id);
                  setReplyText('');
                }}
              >
                Reply
              </button>
              {canDelete && (
                <button
                  type="button"
                  className="cmt-action cmt-action--delete"
                  onClick={async () => {
                    try {
                      const res = await apiRequest<{ comments: MediaComment[] }>(
                        `/api/comments/${mediaType}/${mediaId}/${c.id}`,
                        { method: 'DELETE' }
                      );
                      setComments(res.comments);
                    } catch {
                      setComments(deleteComment(mediaType, mediaId, c.id));
                    }
                  }}
                >
                  Delete
                </button>
              )}
            </div>}

            {!isCollapsed && isReplying && (
              <form
                className="cmt-reply-form"
                onSubmit={(e) => handleReplySubmit(c.id, e)}
              >
                <input
                  type="text"
                  className="cmt-input cmt-input--sm"
                  placeholder={`Reply to ${c.author}…`}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  maxLength={600}
                  autoFocus
                />
                <Button type="submit" variant="primary" size="sm" disabled={!replyText.trim()}>
                  Reply
                </Button>
              </form>
            )}

            {!isCollapsed && replies.length > 0 && (
              <div className="cmt-children">
                {replies.map((r) => renderNode(r, depth + 1))}
              </div>
            )}
            {isCollapsed && replies.length > 0 && (
              <button
                type="button"
                className="cmt-expand-thread"
                onClick={() => setCollapsedIds((current) => {
                  const next = new Set(current);
                  next.delete(c.id);
                  return next;
                })}
              >
                Continue this thread · {replies.length} {replies.length === 1 ? 'reply' : 'replies'} hidden
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="comments-section" aria-label="Comments">
      <div className="comments-section__head">
        <h2 className="comments-section__title">
          Comments <span className="comments-section__count">{comments.length}</span>
        </h2>
        <div className="cmt-sort" role="group" aria-label="Sort comments">
          <button type="button" className={sortMode === 'top' ? 'is-active' : ''} onClick={() => setSortMode('top')}>Top</button>
          <button type="button" className={sortMode === 'new' ? 'is-active' : ''} onClick={() => setSortMode('new')}>New</button>
        </div>
      </div>

      <form className="cmt-composer" onSubmit={handleSubmit}>
        <input
          type="text"
          className="cmt-input"
          placeholder={`Write a comment as ${user?.name || 'Guest'}…`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={600}
        />
        <Button type="submit" variant="primary" size="sm" disabled={!text.trim()}>
          Post
        </Button>
      </form>

      {roots.length === 0 ? (
        <p className="comments-section__empty">No comments yet.</p>
      ) : (
        <div className="cmt-thread">{roots.map((c) => renderNode(c, 0))}</div>
      )}
    </section>
  );
}
