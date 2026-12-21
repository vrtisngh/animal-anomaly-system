import { FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Loader2,
  LogIn,
  MessageCircle,
  Send,
  Trash2,
} from 'lucide-react';
import {
  addReportComment,
  deleteReportComment,
  subscribeToComments,
} from '../services/reportsService';
import { REPORT_LIMITS, ReportComment } from '../types/report';
import { formatAbsoluteTime, formatRelativeTime } from '../utils/geo';

interface ReportCommentsSectionProps {
  reportId: string;
  currentUser: User | null;
  onRequestSignIn: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function ReportCommentsSection({
  reportId,
  currentUser,
  onRequestSignIn,
}: ReportCommentsSectionProps) {
  const [comments, setComments] = useState<ReportComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [commentText, setCommentText] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setLoadError(null);
    setCommentText('');
    setPostError(null);
    setConfirmDeleteId(null);
    setDeleteError(null);

    const unsubscribe = subscribeToComments(
      reportId,
      (nextComments) => {
        setComments(nextComments);
        setIsLoading(false);
      },
      () => {
        setIsLoading(false);
        setLoadError('Could not load comments right now.');
      }
    );

    return unsubscribe;
  }, [reportId]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!currentUser || isPosting) return;

    const trimmed = commentText.trim();
    if (trimmed.length === 0) {
      setPostError('Please write a comment before posting.');
      return;
    }
    if (trimmed.length > REPORT_LIMITS.commentMax) {
      setPostError(
        `Comments must be ${REPORT_LIMITS.commentMax} characters or fewer.`
      );
      return;
    }

    setPostError(null);
    setIsPosting(true);
    try {
      await addReportComment(reportId, trimmed, currentUser);
      setCommentText('');
    } catch (error) {
      setPostError(
        error instanceof Error
          ? error.message
          : 'Could not post your comment. Please try again.'
      );
    } finally {
      setIsPosting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (deletingId) return;
    setDeleteError(null);
    setDeletingId(commentId);
    try {
      await deleteReportComment(reportId, commentId);
      setConfirmDeleteId(null);
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : 'Could not delete this comment.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      aria-label="Comments"
      className="border-t border-[#ece2d1] pt-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 font-display text-[15px] font-semibold text-[#1f241f]">
          <MessageCircle className="h-4 w-4 text-[#1c4a38]" aria-hidden="true" />
          <span>Comments</span>
        </h3>
        <span className="text-xs font-bold text-[#6a685b] tabular-nums">
          {comments.length}
        </span>
      </div>

      {/* Comments list */}
      <div className="mt-3">
        {isLoading ? (
          <div className="flex items-center gap-2 rounded-2xl bg-[#f5eee1] px-4 py-3 text-xs font-medium text-[#6a685b]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>Loading comments…</span>
          </div>
        ) : loadError ? (
          <p className="rounded-2xl border border-[#ecc4bc] bg-[#fbe9e4] px-3.5 py-2.5 text-xs font-semibold text-[#9a2e22]">
            {loadError}
          </p>
        ) : comments.length === 0 ? (
          <p className="rounded-2xl bg-[#f5eee1] px-4 py-3 text-xs font-medium text-[#6a685b]">
            No comments yet. Share an update if you have news about this animal.
          </p>
        ) : (
          <ul className="space-y-2.5" role="list">
            {comments.map((comment) => {
              const isAuthor = Boolean(
                currentUser && currentUser.uid === comment.authorId
              );
              const isConfirming = confirmDeleteId === comment.id;
              const isDeleting = deletingId === comment.id;

              return (
                <li
                  key={comment.id}
                  className="rounded-2xl border border-[#ebe1cf] bg-[#faf5ec] px-3.5 py-3"
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e2ede6] text-[11px] font-extrabold text-[#1c4a38]"
                      aria-hidden="true"
                    >
                      {getInitials(comment.authorName)}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                        <span className="truncate text-xs font-bold text-[#1f241f]">
                          {comment.authorName}
                        </span>
                        <time
                          dateTime={comment.createdAt}
                          title={formatAbsoluteTime(comment.createdAt)}
                          className="shrink-0 text-[11px] font-medium text-[#6a685b] tabular-nums"
                        >
                          {formatRelativeTime(comment.createdAt)}
                          <span className="mx-1 text-[#c5b69d]" aria-hidden="true">
                            ·
                          </span>
                          {formatAbsoluteTime(comment.createdAt)}
                        </time>
                      </div>

                      <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#2c312b]">
                        {comment.text}
                      </p>

                      {isAuthor && !isConfirming && (
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setConfirmDeleteId(comment.id);
                          }}
                          className="mt-1.5 inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[11px] font-bold text-[#b53728] transition-colors hover:bg-[#fbe9e4]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}

                      {isAuthor && isConfirming && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-[#8a281c]">
                            Delete this comment?
                          </span>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isDeleting}
                            className="rounded-lg border border-[#dfd2bc] bg-[#fffdf8] px-2 py-1 text-[11px] font-bold text-[#3f463d] hover:bg-[#f2eadc] disabled:opacity-60"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(comment.id)}
                            disabled={isDeleting}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#b53728] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#962a1d] disabled:opacity-70"
                          >
                            {isDeleting && (
                              <Loader2
                                className="h-3 w-3 animate-spin"
                                aria-hidden="true"
                              />
                            )}
                            <span>{isDeleting ? 'Deleting…' : 'Confirm'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {deleteError && (
          <p className="mt-2 text-xs font-bold text-[#b53728]">{deleteError}</p>
        )}
      </div>

      {/* Add comment form or sign-in prompt */}
      <div className="mt-3.5">
        {currentUser ? (
          <form onSubmit={handleSubmit} className="space-y-2" noValidate>
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor={`comment-input-${reportId}`}
                  className="text-xs font-bold text-[#3c433b]"
                >
                  Add a comment
                </label>
                <span
                  className={`text-xs tabular-nums ${
                    commentText.length >= REPORT_LIMITS.commentMax
                      ? 'font-bold text-[#b53728]'
                      : 'text-[#6a685b]'
                  }`}
                >
                  {commentText.length}/{REPORT_LIMITS.commentMax}
                </span>
              </div>
              <textarea
                id={`comment-input-${reportId}`}
                rows={2}
                maxLength={REPORT_LIMITS.commentMax}
                value={commentText}
                onChange={(e) => {
                  setCommentText(e.target.value);
                  if (postError) setPostError(null);
                }}
                placeholder="Share a quick sighting update or helpful tip…"
                className="mt-1.5 w-full resize-none rounded-2xl border border-[#dfd2bc] bg-[#fffdf8] px-3.5 py-2.5 text-sm leading-relaxed text-[#1f241f] placeholder:text-[#8d887b] focus:border-[#1c4a38] focus:outline-none focus:ring-2 focus:ring-[#1c4a38]/15"
              />
            </div>

            {postError && (
              <p className="text-xs font-bold text-[#b53728]">{postError}</p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPosting || commentText.trim().length === 0}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl bg-[#1c4a38] px-4 py-2 text-xs font-bold text-[#faf5ec] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#15392b] disabled:cursor-not-allowed disabled:opacity-55"
              >
                {isPosting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isPosting ? 'Posting…' : 'Post comment'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e6dac4] bg-[#f5eee1] px-4 py-3">
            <span className="text-xs font-semibold text-[#4e564d]">
              Sign in to join the conversation and post a comment.
            </span>
            <button
              type="button"
              onClick={onRequestSignIn}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-[#1c4a38] px-3 py-1.5 text-xs font-bold text-[#faf5ec] transition-colors hover:bg-[#15392b] whitespace-nowrap"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign in</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
