import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { CreateRequestPayloadDto } from './dto/create-request.dto';

@Injectable()
export class ParsePayloadPipe
  implements PipeTransform<string, Promise<CreateRequestPayloadDto>>
{
  async transform(value: string | undefined) {
    if (!value) {
      throw new BadRequestException({
        message: 'Request payload is required',
        details: { field: 'payload' }
      });
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(value);
    } catch {
      throw new BadRequestException({
        message: 'Request payload must be valid JSON',
        details: { field: 'payload' }
      });
    }

    const dto = plainToInstance(CreateRequestPayloadDto, parsed, {
      enableImplicitConversion: true
    });
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true
    });

    if (errors.length > 0) {
      throw new BadRequestException({
        message: 'Request payload validation failed',
        details: errors.flatMap((error) => ({
          field: `payload.${error.property}`,
          messages: Object.values(error.constraints ?? {})
        }))
      });
    }

    return dto;
  }
}
