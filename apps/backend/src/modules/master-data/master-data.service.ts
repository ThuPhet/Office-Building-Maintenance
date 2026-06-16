import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class MasterDataService {
  constructor(private readonly prisma: PrismaService) {}

  async listLocations() {
    const locations = await this.prisma.location.findMany({
      where: { isActive: true },
      orderBy: [{ floorNo: 'asc' }, { roomCode: 'asc' }]
    });

    return locations.map((location) => ({
      id: location.id.toString(),
      floorNo: location.floorNo,
      roomCode: location.roomCode,
      roomName: location.roomName,
      description: location.description ?? undefined
    }));
  }

  async listCategories() {
    const categories = await this.prisma.requestCategory.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' }
    });

    return categories.map((category) => ({
      id: category.id.toString(),
      code: category.code,
      name: category.name,
      description: category.description ?? undefined
    }));
  }

  async listPriorities() {
    const priorities = await this.prisma.priorityLevel.findMany({
      where: { isActive: true },
      orderBy: { weight: 'asc' }
    });

    return priorities.map((priority) => ({
      id: priority.id.toString(),
      code: priority.code,
      name: priority.name,
      weight: priority.weight,
      defaultSlaHours: priority.defaultSlaHours,
      description: priority.description ?? undefined
    }));
  }
}
