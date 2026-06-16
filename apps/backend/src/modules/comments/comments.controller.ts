import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query } from '@nestjs/common';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { CommentsService } from './comments.service';
import { ListCommentsQueryDto } from './dto/list-comments-query.dto';
import { PostCommentDto } from './dto/post-comment.dto';

@Controller('requests/:requestId/comments')
@Roles('EMPLOYEE', 'MANAGER', 'TECHNICIAN')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get()
  list(
    @Param('requestId', ParseIntPipe) requestId: number,
    @Query() query: ListCommentsQueryDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.commentsService.list(requestId, query, user);
  }

  @Post()
  @HttpCode(201)
  post(
    @Param('requestId', ParseIntPipe) requestId: number,
    @Body() dto: PostCommentDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.commentsService.post(requestId, dto, user);
  }
}
