export interface CommentAuthorDto {
  id: string;
  username: string;
  fullName: string;
}

export interface RequestCommentDto {
  id: string;
  requestId: string;
  parentCommentId?: string;
  author: CommentAuthorDto;
  content: string;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
  replies: RequestCommentDto[];
}

export interface RequestCommentsResponseDto {
  items: RequestCommentDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}
