import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Role, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import type { Response } from 'express';

import { PrismaService } from '../../common/prisma/prisma.service';
import type { StorageAdapter } from '../../common/storage/storage.adapter';
import { STORAGE_ADAPTER } from '../../common/storage/storage.constants';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import type { UploadedFile } from '../../common/upload/uploaded-file';
import { validateUploadedFiles } from '../../common/upload/validate-uploaded-files';
import type {
  CurrentUserDto,
  LoginResponseDto,
  RefreshResponseDto
} from './dto/auth-response.dto';
import type { ChangePasswordDto } from './dto/change-password.dto';
import type { UpdateProfileDto } from './dto/update-profile.dto';

type UserWithRole = User & { role: Role };

interface RefreshTokenPayload {
  sub: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(STORAGE_ADAPTER)
    private readonly storage: StorageAdapter
  ) {}

  async validateCredentials(identifier: string, password: string) {
    const normalizedIdentifier = identifier.trim();
    const user = await this.findUserByIdentifier(normalizedIdentifier);

    if (!user) {
      throw new UnauthorizedException('Invalid username/email or password');
    }

    if (user.accountStatus !== 'Active') {
      throw new ForbiddenException('Account is not active');
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid username/email or password');
    }

    return user;
  }

  async login(
    identifier: string,
    password: string,
    response: Response
  ): Promise<LoginResponseDto> {
    const user = await this.validateCredentials(identifier, password);
    const accessToken = await this.signAccessToken(user);
    const refreshToken = await this.signRefreshToken(user);

    this.setRefreshCookie(response, refreshToken);

    return {
      accessToken,
      user: this.toCurrentUser(user)
    };
  }

  async refresh(
    refreshToken: string | undefined,
    response: Response
  ): Promise<RefreshResponseDto> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    let payload: RefreshTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(
        refreshToken,
        {
          secret: this.configService.getOrThrow<string>('auth.refreshSecret')
        }
      );
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.getActiveUserById(payload.sub);
    const accessToken = await this.signAccessToken(user);
    const nextRefreshToken = await this.signRefreshToken(user);

    this.setRefreshCookie(response, nextRefreshToken);

    return {
      accessToken,
      user: this.toCurrentUser(user)
    };
  }

  logout(response: Response) {
    response.cookie('refresh_token', '', {
      httpOnly: true,
      secure: this.isCookieSecure(),
      sameSite: 'lax',
      maxAge: 0,
      path: '/api/v1/auth'
    });

    return { loggedOut: true };
  }

  async getCurrentUser(userId: string): Promise<CurrentUserDto> {
    const user = await this.getActiveUserById(userId, true);

    return this.toCurrentUser(user);
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto
  ): Promise<CurrentUserDto> {
    const user = await this.getActiveUserById(userId, true);
    const data: Partial<Pick<User, 'fullName' | 'phone'>> = {};

    if (dto.fullName !== undefined) {
      data.fullName = dto.fullName.trim();
    }

    if ('phone' in dto) {
      data.phone = dto.phone?.trim() || null;
    }

    if (!('fullName' in data) && !('phone' in data)) {
      throw new BadRequestException('At least one profile field is required');
    }

    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data,
      include: { role: true }
    });

    return this.toCurrentUser(updated);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.getActiveUserById(userId, true);
    const isPasswordValid = await bcrypt.compare(
      dto.currentPassword,
      user.passwordHash
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash }
    });

    return { updated: true };
  }

  async updateAvatar(
    userId: string,
    avatar: UploadedFile | undefined
  ): Promise<CurrentUserDto> {
    if (!avatar) {
      throw new BadRequestException({
        message: 'Upload one avatar image.',
        details: { field: 'avatar' }
      });
    }

    validateUploadedFiles([avatar], 'avatar');

    const user = await this.getActiveUserById(userId, true);
    const previousStoredPath = this.avatarUrlToStoredPath(user.avatarUrl);
    const stored = await this.storage.save(`avatars/${user.id.toString()}`, avatar);
    const avatarUrl = `/uploads/${stored.storedPath}`;

    try {
      const updated = await this.prisma.user.update({
        where: { id: user.id },
        data: { avatarUrl },
        include: { role: true }
      });

      if (previousStoredPath) {
        await this.storage.remove(previousStoredPath).catch(() => undefined);
      }

      return this.toCurrentUser(updated);
    } catch (error) {
      await this.storage.remove(stored.storedPath).catch(() => undefined);
      throw error;
    }
  }

  async signAccessToken(user: UserWithRole) {
    return this.jwtService.signAsync(
      {
        sub: user.id.toString(),
        username: user.username,
        role: user.role.code
      },
      {
        secret: this.configService.getOrThrow<string>('auth.accessSecret'),
        expiresIn: this.configService.getOrThrow<number>('auth.accessTtl')
      }
    );
  }

  async signRefreshToken(user: UserWithRole) {
    return this.jwtService.signAsync(
      {
        sub: user.id.toString()
      },
      {
        secret: this.configService.getOrThrow<string>('auth.refreshSecret'),
        expiresIn: this.configService.getOrThrow<number>('auth.refreshTtl')
      }
    );
  }

  private async findUserByIdentifier(identifier: string) {
    const byUsername = await this.prisma.user.findUnique({
      where: { username: identifier },
      include: { role: true }
    });

    if (byUsername) {
      return byUsername;
    }

    return this.prisma.user.findUnique({
      where: { email: identifier },
      include: { role: true }
    });
  }

  private async getActiveUserById(userId: string, asUnauthorized = false) {
    let id: bigint;

    try {
      id = BigInt(userId);
    } catch {
      throw new UnauthorizedException('Invalid user context');
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true }
    });

    if (!user) {
      throw new UnauthorizedException('User no longer exists');
    }

    if (user.accountStatus !== 'Active') {
      if (asUnauthorized) {
        throw new UnauthorizedException('User is not active');
      }

      throw new ForbiddenException('Account is not active');
    }

    return user;
  }

  private setRefreshCookie(response: Response, refreshToken: string) {
    response.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: this.isCookieSecure(),
      sameSite: 'lax',
      maxAge: this.configService.getOrThrow<number>('auth.refreshTtl') * 1000,
      path: '/api/v1/auth'
    });
  }

  private isCookieSecure() {
    return this.configService.get<boolean>('auth.cookieSecure') ?? false;
  }

  private toCurrentUser(user: UserWithRole): CurrentUserDto {
    return {
      id: user.id.toString(),
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone ?? undefined,
      avatarUrl: user.avatarUrl ?? undefined,
      accountStatus: user.accountStatus,
      createdAt: user.createdAt.toISOString(),
      role: user.role.code as AuthenticatedUser['role']
    };
  }

  private avatarUrlToStoredPath(avatarUrl: string | null | undefined) {
    const prefix = '/uploads/';

    if (!avatarUrl?.startsWith(prefix)) {
      return null;
    }

    return avatarUrl.slice(prefix.length);
  }
}
