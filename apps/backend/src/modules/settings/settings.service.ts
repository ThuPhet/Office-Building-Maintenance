import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  PriorityLevel,
  SystemConfiguration,
  UserUiPreference
} from '@prisma/client';

import { TERMINAL_STATUS_CODES_FOR_OVERDUE } from '../../common/lib/overdue';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { MasterDataService } from '../master-data/master-data.service';
import type {
  ManagerSettingsDto,
  ManagerSettingsExportDto
} from './dto/manager-settings-response.dto';
import type { UpdateManagerAppearanceDto } from './dto/update-manager-appearance.dto';
import type { UpdateSystemConfigurationDto } from './dto/update-system-configuration.dto';

const SYSTEM_CONFIGURATION_ID = 1;
const DEFAULT_PRIORITY_CODE = 'MED';
const DEFAULT_WORKLOAD_LIMIT = 5;
const DEFAULT_APPEARANCE = {
  themeMode: 'SYSTEM_LIGHT' as const,
  language: 'en-US',
  timeZone: 'Asia/Saigon'
};

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly masterData: MasterDataService,
    private readonly config: ConfigService
  ) {}

  async getManagerSettings(
    user: AuthenticatedUser
  ): Promise<ManagerSettingsDto> {
    const [
      statuses,
      priorities,
      categories,
      locations,
      roles,
      systemConfiguration,
      appearance
    ] = await Promise.all([
      this.prisma.requestStatus.findMany({
        orderBy: { displayOrder: 'asc' }
      }),
      this.masterData.listPriorities(),
      this.masterData.listCategories(),
      this.masterData.listLocations(),
      this.prisma.role.findMany({
        orderBy: { code: 'asc' }
      }),
      this.ensureSystemConfiguration(),
      this.getAppearanceForUser(user.userId)
    ]);

    return {
      statuses: statuses.map((status) => ({
        code: status.code,
        label: status.name,
        terminal: status.isTerminal,
        displayOrder: status.displayOrder
      })),
      priorities: priorities.map((priority) => ({
        id: priority.id,
        code: priority.code,
        name: priority.name,
        weight: priority.weight,
        defaultSlaHours: priority.defaultSlaHours
      })),
      categories: categories.map((category) => ({
        id: category.id,
        code: category.code,
        name: category.name
      })),
      locations: locations.map((location) => ({
        id: location.id,
        floorNo: location.floorNo,
        roomCode: location.roomCode,
        roomName: location.roomName
      })),
      roles: roles.map((role) => ({
        code: role.code,
        name: role.name
      })),
      upload: {
        maxFilesPerAction: this.config.get<number>(
          'storage.maxFilesPerAction',
          3
        ),
        maxFileMb: this.config.get<number>('storage.maxFileMb', 5),
        allowedMimeTypes: this.config.get<readonly string[]>(
          'storage.allowedMimeTypes',
          ['image/jpeg', 'image/png']
        )
      },
      workflow: {
        terminalStatuses: TERMINAL_STATUS_CODES_FOR_OVERDUE
      },
      systemConfiguration: this.toSystemConfigurationDto(systemConfiguration),
      appearance: this.toAppearanceDto(appearance),
      capabilities: {
        canEditProfile: true,
        canChangePassword: true,
        canUpdateNotifications: true,
        canUpdateSystemConfiguration: true,
        canUpdateAppearance: true,
        canExportSystemData: true,
        canBackupDatabase: false,
        canRestoreBackup: false,
        canUseAutoAssignmentRules: false
      }
    };
  }

  async updateSystemConfiguration(
    dto: UpdateSystemConfigurationDto
  ): Promise<ManagerSettingsDto['systemConfiguration']> {
    if (
      dto.defaultPriorityCode === undefined &&
      dto.technicianWorkloadLimit === undefined
    ) {
      throw new BadRequestException('At least one configuration field is required');
    }

    const current = await this.ensureSystemConfiguration();
    const data: Partial<
      Pick<SystemConfiguration, 'defaultPriorityCode' | 'technicianWorkloadLimit'>
    > = {};

    if (dto.defaultPriorityCode !== undefined) {
      const priority = await this.findActivePriority(dto.defaultPriorityCode);

      if (!priority) {
        throw new BadRequestException({
          message: 'Default priority is not available',
          details: { field: 'defaultPriorityCode' }
        });
      }

      data.defaultPriorityCode = priority.code;
    }

    if (dto.technicianWorkloadLimit !== undefined) {
      data.technicianWorkloadLimit = dto.technicianWorkloadLimit;
    }

    const updated = await this.prisma.systemConfiguration.update({
      where: { id: current.id },
      data
    });

    return this.toSystemConfigurationDto(updated);
  }

  async updateAppearance(
    user: AuthenticatedUser,
    dto: UpdateManagerAppearanceDto
  ): Promise<ManagerSettingsDto['appearance']> {
    if (
      dto.themeMode === undefined &&
      dto.language === undefined &&
      dto.timeZone === undefined
    ) {
      throw new BadRequestException('At least one appearance field is required');
    }

    const userId = BigInt(user.userId);
    const data = {
      ...(dto.themeMode !== undefined ? { themeMode: dto.themeMode } : {}),
      ...(dto.language !== undefined ? { language: dto.language.trim() } : {}),
      ...(dto.timeZone !== undefined ? { timeZone: dto.timeZone.trim() } : {})
    };
    const preference = await this.prisma.userUiPreference.upsert({
      where: { userId },
      create: {
        userId,
        ...DEFAULT_APPEARANCE,
        ...data
      },
      update: data
    });

    return this.toAppearanceDto(preference);
  }

  async exportSystemData(): Promise<ManagerSettingsExportDto> {
    const requests = await this.prisma.maintenanceRequest.findMany({
      include: {
        requester: { select: { username: true, fullName: true, email: true } },
        currentStatus: true,
        location: true,
        reportedCategory: true,
        reportedPriority: true,
        category: true,
        priority: true,
        assignments: {
          where: { isActive: true },
          include: {
            technician: { select: { username: true, fullName: true } }
          },
          take: 1
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    const header = [
      'ticketNo',
      'title',
      'status',
      'requester',
      'requesterEmail',
      'location',
      'category',
      'priority',
      'activeTechnician',
      'createdAt',
      'dueAt'
    ];
    const rows = requests.map((request) => {
      const assignment = request.assignments[0];

      return [
        request.ticketNo,
        request.title,
        request.currentStatus.name,
        request.requester.fullName,
        request.requester.email,
        `${request.location.roomCode} - ${request.location.roomName}`,
        (request.category ?? request.reportedCategory)?.name ?? '',
        (request.priority ?? request.reportedPriority)?.name ?? '',
        assignment?.technician.fullName ?? '',
        request.createdAt.toISOString(),
        request.dueAt?.toISOString() ?? ''
      ];
    });
    const content = [header, ...rows]
      .map((row) => row.map((value) => this.csvCell(value)).join(','))
      .join('\n');
    const date = new Date().toISOString().slice(0, 10);

    return {
      fileName: `facilityos-system-data-${date}.csv`,
      contentType: 'text/csv; charset=utf-8',
      content
    };
  }

  async getDefaultPriority(): Promise<PriorityLevel | null> {
    const configuration = await this.ensureSystemConfiguration();

    return this.findActivePriority(configuration.defaultPriorityCode);
  }

  async getTechnicianWorkloadLimit(): Promise<number> {
    const configuration = await this.ensureSystemConfiguration();

    return configuration.technicianWorkloadLimit;
  }

  private async ensureSystemConfiguration(): Promise<SystemConfiguration> {
    const existing = await this.prisma.systemConfiguration.findUnique({
      where: { id: SYSTEM_CONFIGURATION_ID }
    });

    if (existing) {
      return existing;
    }

    const priority = await this.findActivePriority(DEFAULT_PRIORITY_CODE);

    return this.prisma.systemConfiguration.create({
      data: {
        id: SYSTEM_CONFIGURATION_ID,
        defaultPriorityCode: priority?.code ?? DEFAULT_PRIORITY_CODE,
        technicianWorkloadLimit: DEFAULT_WORKLOAD_LIMIT
      }
    });
  }

  private async findActivePriority(code: string) {
    return this.prisma.priorityLevel.findFirst({
      where: {
        code: code.trim().toUpperCase(),
        isActive: true
      }
    });
  }

  private async getAppearanceForUser(userId: string) {
    return this.prisma.userUiPreference.findUnique({
      where: { userId: BigInt(userId) }
    });
  }

  private toSystemConfigurationDto(configuration: SystemConfiguration) {
    return {
      defaultPriorityCode: configuration.defaultPriorityCode,
      technicianWorkloadLimit: configuration.technicianWorkloadLimit,
      autoAssignmentMode: 'DISABLED' as const
    };
  }

  private toAppearanceDto(preference: UserUiPreference | null) {
    return {
      themeMode:
        preference?.themeMode === DEFAULT_APPEARANCE.themeMode
          ? preference.themeMode
          : DEFAULT_APPEARANCE.themeMode,
      language: preference?.language ?? DEFAULT_APPEARANCE.language,
      timeZone: preference?.timeZone ?? DEFAULT_APPEARANCE.timeZone
    };
  }

  private csvCell(value: string | number | null | undefined) {
    const text = String(value ?? '');

    return `"${text.replace(/"/g, '""')}"`;
  }
}
