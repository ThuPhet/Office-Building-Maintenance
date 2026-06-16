import { render, screen } from '@testing-library/react';

import { CommentItem } from '../comment-item';
import type { RequestComment } from '../../types/comment.types';

describe('CommentItem', () => {
  it('renders a reply action only for top-level comments', () => {
    const onReply = vi.fn();
    const { rerender } = render(
      <CommentItem comment={createComment()} onReply={onReply} />
    );

    expect(screen.getByRole('button', { name: /reply/i })).toBeInTheDocument();

    rerender(<CommentItem comment={createComment()} depth={1} onReply={onReply} />);

    expect(screen.queryByRole('button', { name: /reply/i })).not.toBeInTheDocument();
  });
});

function createComment(): RequestComment {
  return {
    id: '1',
    requestId: '100',
    author: {
      id: '1',
      username: 'employee.demo',
      fullName: 'Employee Demo'
    },
    content: 'Please confirm the latest status.',
    createdAt: '2026-04-30T08:00:00.000Z',
    updatedAt: '2026-04-30T08:00:00.000Z',
    isEdited: false,
    replies: []
  };
}
