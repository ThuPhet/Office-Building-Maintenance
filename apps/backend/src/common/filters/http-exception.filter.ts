import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus
} from '@nestjs/common';
import type { Response } from 'express';

import { ERROR_CODES, type ErrorCode } from '../constants/error-codes.constant';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const payload =
      exception instanceof HttpException ? exception.getResponse() : null;

    const message = this.resolveMessage(payload, exception);
    const details = this.resolveDetails(payload);

    response.status(status).json({
      success: false,
      error: {
        code: this.resolveCode(status, payload),
        message,
        details
      }
    });
  }

  private resolveMessage(payload: unknown, exception: unknown) {
    if (typeof payload === 'string') {
      return payload;
    }

    if (
      typeof payload === 'object' &&
      payload !== null &&
      'message' in payload &&
      typeof payload['message'] === 'string'
    ) {
      return payload['message'];
    }

    if (Array.isArray((payload as { message?: unknown[] } | null)?.message)) {
      return 'Request validation failed';
    }

    if (exception instanceof Error) {
      return exception.message;
    }

    return 'Unexpected server error';
  }

  private resolveCode(status: number, payload: unknown): ErrorCode {
    if (
      typeof payload === 'object' &&
      payload !== null &&
      'code' in payload &&
      typeof payload.code === 'string' &&
      payload.code in ERROR_CODES
    ) {
      return payload.code as ErrorCode;
    }

    switch (status) {
      case HttpStatus.BAD_REQUEST:
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return ERROR_CODES.VALIDATION_ERROR;
      case HttpStatus.UNAUTHORIZED:
        return ERROR_CODES.UNAUTHORIZED;
      case HttpStatus.FORBIDDEN:
        return ERROR_CODES.FORBIDDEN;
      case HttpStatus.NOT_FOUND:
        return ERROR_CODES.NOT_FOUND;
      case HttpStatus.CONFLICT:
        return ERROR_CODES.CONFLICT;
      default:
        return ERROR_CODES.INTERNAL_SERVER_ERROR;
    }
  }

  private resolveDetails(payload: unknown) {
    if (typeof payload !== 'object' || payload === null) {
      return undefined;
    }

    if ('details' in payload) {
      return payload.details;
    }

    if (
      'message' in payload &&
      Array.isArray((payload as { message?: unknown }).message)
    ) {
      return (payload as { message: unknown[] }).message;
    }

    return undefined;
  }
}
