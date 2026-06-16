import { formatDateTime } from '@/shared/lib/format';
import type { RequestComment } from '../types/comment.types';

interface CommentItemProps {
  comment: RequestComment;
  depth?: 0 | 1;
  onReply?: (comment: RequestComment) => void;
}

export function CommentItem({
  comment,
  depth = 0,
  onReply
}: CommentItemProps) {
  const initials = getInitials(comment.author.fullName);

  return (
    <li className={`comment-item comment-item--depth-${depth}`}>
      <div className="comment-item__avatar" aria-hidden="true">
        {initials}
      </div>
      <div className="comment-item__body">
        <div className="comment-item__meta">
          <strong>{comment.author.fullName}</strong>
          <span>{formatDateTime(comment.createdAt)}</span>
          {comment.isOptimistic ? <em>Sending</em> : null}
        </div>
        <p>{comment.content}</p>
        {depth === 0 && onReply ? (
          <button
            className="comment-item__reply"
            onClick={() => onReply(comment)}
            type="button"
          >
            Reply
          </button>
        ) : null}
      </div>
    </li>
  );
}

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}
