'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
    if (!user) return;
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
    if (!user) return;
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
    const sortByMode = (items: MediaComment[]) => [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    for (const [id, replies] of map) map.set(id, sortByMode(replies));
    return { roots: sortByMode(rootList), childrenMap: map };
  }, [comments]);

  const renderNode = (c: MediaComment, depth: number) => {
    const replies = childrenMap.get(c.id) || [];
    const canDelete = Boolean(user?.id && c.authorId === user.id);
    const isReplying = replyingTo === c.id;
    const isCollapsed = collapsedIds.has(c.id);
    const replyCount = c.replyCount ?? replies.length;

    return (
      <div
        key={c.id}
        className={`cmt-node ${depth > 0 ? 'cmt-node--reply' : ''}`}
      >
        <div className="cmt-row">
          <div className={`cmt-avatar ${depth > 0 ? 'cmt-avatar--reply' : ''}`} aria-hidden="true">
            {c.author.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?'}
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
                className={`cmt-like ${c.likedByMe ? 'is-liked' : ''}`}
                aria-label={c.likedByMe ? 'Unlike comment' : 'Like comment'}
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
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.7c0 5.2-8.8 10.5-8.8 10.5S3.2 13.9 3.2 8.7A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.5Z" /></svg>
                {c.likes > 0 && <span>{c.likes}</span>}
              </button>
              {user && <button
                type="button"
                className="cmt-action"
                onClick={() => {
                  setReplyingTo(isReplying ? null : c.id);
                  setReplyText('');
                }}
              >
                {replyCount > 0 ? `Reply · ${replyCount}` : 'Reply'}
              </button>}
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
                Continue this thread · {replyCount} {replyCount === 1 ? 'reply' : 'replies'} hidden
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
      </div>

      {user ? (
        <form className="cmt-composer" onSubmit={handleSubmit}>
          <div className="cmt-avatar cmt-avatar--composer" aria-hidden="true">
            {user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?'}
          </div>
          <input
            type="text"
            className="cmt-input"
            placeholder="Add a comment…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={600}
          />
          <Button type="submit" variant="primary" size="sm" disabled={!text.trim()}>
            Post
          </Button>
        </form>
      ) : (
        <div className="comments-section__signin">
          <span>Join the conversation</span>
          <Link href="/sign-in">Sign in to comment</Link>
        </div>
      )}

      {roots.length === 0 ? (
        <p className="comments-section__empty">No comments yet.</p>
      ) : (
        <div className="cmt-thread">{roots.map((c) => renderNode(c, 0))}</div>
      )}
    </section>
  );
}
