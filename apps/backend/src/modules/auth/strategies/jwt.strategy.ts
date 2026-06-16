import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import {
  ROLE_CODES,
  type RoleCode
} from '../../../common/constants/roles.constant';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user';

interface JwtPayload {
  sub: string;
  username: string;
  role: RoleCode;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('auth.accessSecret')
    });
  }

  validate(payload: JwtPayload): AuthenticatedUser {
    if (!ROLE_CODES.includes(payload.role)) {
      throw new UnauthorizedException('Invalid role claim');
    }

    return {
      userId: payload.sub,
      username: payload.username,
      role: payload.role
    };
  }
}
