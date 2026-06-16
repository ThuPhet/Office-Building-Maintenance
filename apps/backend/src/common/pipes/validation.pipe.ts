import {
  BadRequestException,
  UnprocessableEntityException,
  ValidationPipe
} from '@nestjs/common';
import type { ValidationError } from 'class-validator';

interface ValidationFieldError {
  field: string;
  messages: string[];
}

export function createValidationPipe() {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: {
      enableImplicitConversion: true
    },
    exceptionFactory: (errors) => {
      const fieldErrors = flattenValidationErrors(errors);
      const requestedRoleError = fieldErrors.find(
        (error) => error.field === 'requestedRole'
      );

      if (requestedRoleError) {
        return new UnprocessableEntityException({
          message: 'Requested role is not allowed',
          details: { field: 'requestedRole' }
        });
      }

      return new BadRequestException({
        message: 'Request validation failed',
        details: fieldErrors
      });
    }
  });
}

function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = ''
): ValidationFieldError[] {
  return errors.flatMap((error) => {
    const fieldPath = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;
    const ownError = error.constraints
      ? [
          {
            field: fieldPath,
            messages: Object.values(error.constraints)
          }
        ]
      : [];

    return [
      ...ownError,
      ...flattenValidationErrors(error.children ?? [], fieldPath)
    ];
  });
}
