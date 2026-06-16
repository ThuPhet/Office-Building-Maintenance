import { Body, Controller, HttpCode, Post } from '@nestjs/common';

import { Public } from '../../common/decorators/public.decorator';
import { RegisterRequestDto } from './dto/register-request.dto';
import { RegistrationRequestsService } from './registration-requests.service';

@Controller('auth')
export class PublicRegistrationRequestsController {
  constructor(
    private readonly registrationRequestsService: RegistrationRequestsService
  ) {}

  @Public()
  @Post('register-request')
  @HttpCode(201)
  register(@Body() dto: RegisterRequestDto) {
    return this.registrationRequestsService.create(dto);
  }
}
