import { Body, Controller, Get, Patch, Res } from '@nestjs/common';
import type { Response } from 'express';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { UpdateManagerAppearanceDto } from './dto/update-manager-appearance.dto';
import { UpdateSystemConfigurationDto } from './dto/update-system-configuration.dto';
import { SettingsService } from './settings.service';

@Controller('manager/settings')
@Roles('MANAGER')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  settings(@CurrentUser() user: AuthenticatedUser) {
    return this.settingsService.getManagerSettings(user);
  }

  @Patch('system-configuration')
  updateSystemConfiguration(@Body() body: UpdateSystemConfigurationDto) {
    return this.settingsService.updateSystemConfiguration(body);
  }

  @Patch('appearance')
  updateAppearance(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateManagerAppearanceDto
  ) {
    return this.settingsService.updateAppearance(user, body);
  }

  @Get('export')
  async export(@Res() response: Response) {
    const file = await this.settingsService.exportSystemData();

    response.setHeader('Content-Type', file.contentType);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${file.fileName}"`
    );
    response.send(file.content);
  }
}
