import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

@Injectable()
export class TicketSequenceService {
  async nextTicketNo(
    tx: Prisma.TransactionClient,
    when = new Date()
  ): Promise<string> {
    const year = when.getUTCFullYear();
    const sequence = await tx.appSequence.upsert({
      where: { name: `ticket_no_${year}` },
      update: { value: { increment: 1 } },
      create: { name: `ticket_no_${year}`, value: 1n }
    });

    return `REQ-${year}-${sequence.value.toString().padStart(6, '0')}`;
  }
}
