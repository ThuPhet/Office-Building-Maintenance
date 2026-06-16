export interface CommentAuthor {
  id: string;
  username: string;
  fullName: string;
}

export interface RequestComment {
  id: string;
  requestId: string;
  parentCommentId?: string;
  author: CommentAuthor;
  content: string;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
  replies: RequestComment[];
  isOptimistic?: boolean;
}

export interface RequestCommentsResponse {
  items: RequestComment[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface PostCommentPayload {
  content: string;
  parentCommentId?: string;
}
