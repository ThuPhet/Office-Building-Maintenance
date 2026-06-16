import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { UploadAvatarInterceptor } from '../../common/upload/upload-avatar.interceptor';
import type { UploadedFile as UploadedAvatarFile } from '../../common/upload/uploaded-file';
import { AuthService } from './auth.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

type RequestWithCookies = Request & {
  cookies?: Record<string, string | undefined>;
};

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response
  ) {
    return this.authService.login(body.identifier, body.password, response);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  refresh(
    @Req() request: RequestWithCookies,
    @Res({ passthrough: true }) response: Response
  ) {
    return this.authService.refresh(request.cookies?.refresh_token, response);
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) response: Response) {
    return this.authService.logout(response);
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getCurrentUser(user.userId);
  }

  @Patch('profile')
  updateProfile(
    @Body() body: UpdateProfileDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.authService.updateProfile(user.userId, body);
  }

  @Post('change-password')
  @HttpCode(200)
  changePassword(
    @Body() body: ChangePasswordDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.authService.changePassword(user.userId, body);
  }

  @Post('avatar')
  @HttpCode(200)
  @UseInterceptors(UploadAvatarInterceptor())
  updateAvatar(
    @UploadedFile() avatar: UploadedAvatarFile | undefined,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.authService.updateAvatar(user.userId, avatar);
  }
}
