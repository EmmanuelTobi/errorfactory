import { Request, Response, NextFunction } from 'express';

/**
 * Possible error codes that can be used across the backend application
 */
export enum ErrorCodes {
  // Authentication & Authorization errors (1000-1999)
  UNAUTHORIZED = 1001,
  FORBIDDEN = 1002,
  INVALID_TOKEN = 1003,
  TOKEN_EXPIRED = 1004,
  INSUFFICIENT_PERMISSIONS = 1005,
  
  // Validation errors (2000-2999)
  VALIDATION_ERROR = 2001,
  INVALID_INPUT = 2002,
  MISSING_REQUIRED_FIELD = 2003,
  INVALID_FORMAT = 2004,
  
  // Resource errors (3000-3999)
  RESOURCE_NOT_FOUND = 3001,
  RESOURCE_ALREADY_EXISTS = 3002,
  RESOURCE_CONFLICT = 3003,
  
  // Database errors (4000-4999)
  DATABASE_ERROR = 4001,
  QUERY_FAILED = 4002,
  CONNECTION_ERROR = 4003,
  TRANSACTION_ERROR = 4004,
  
  // External service errors (5000-5999)
  EXTERNAL_SERVICE_ERROR = 5001,
  SERVICE_UNAVAILABLE = 5002,
  TIMEOUT = 5003,
  
  // Server errors (6000-6999)
  INTERNAL_SERVER_ERROR = 6001,
  NOT_IMPLEMENTED = 6002,
  BAD_GATEWAY = 6003,
  
  // Business logic errors (7000-7999)
  BUSINESS_RULE_VIOLATION = 7001,
  OPERATION_NOT_ALLOWED = 7002,
  
  // File/Upload errors (8000-8999)
  FILE_TOO_LARGE = 8001,
  INVALID_FILE_TYPE = 8002,
  FILE_UPLOAD_ERROR = 8003,
  
  // Rate limiting errors (9000-9999)
  RATE_LIMIT_EXCEEDED = 9001,
  TOO_MANY_REQUESTS = 9002
}

/**
 * HTTP status code mapping for error codes
 */
const HttpStatusCodeMap: Record<ErrorCodes, number> = {
  // Authentication & Authorization
  [ErrorCodes.UNAUTHORIZED]: 401,
  [ErrorCodes.FORBIDDEN]: 403,
  [ErrorCodes.INVALID_TOKEN]: 401,
  [ErrorCodes.TOKEN_EXPIRED]: 401,
  [ErrorCodes.INSUFFICIENT_PERMISSIONS]: 403,
  
  // Validation
  [ErrorCodes.VALIDATION_ERROR]: 400,
  [ErrorCodes.INVALID_INPUT]: 400,
  [ErrorCodes.MISSING_REQUIRED_FIELD]: 400,
  [ErrorCodes.INVALID_FORMAT]: 400,
  
  // Resource
  [ErrorCodes.RESOURCE_NOT_FOUND]: 404,
  [ErrorCodes.RESOURCE_ALREADY_EXISTS]: 409,
  [ErrorCodes.RESOURCE_CONFLICT]: 409,
  
  // Database
  [ErrorCodes.DATABASE_ERROR]: 500,
  [ErrorCodes.QUERY_FAILED]: 500,
  [ErrorCodes.CONNECTION_ERROR]: 503,
  [ErrorCodes.TRANSACTION_ERROR]: 500,
  
  // External service
  [ErrorCodes.EXTERNAL_SERVICE_ERROR]: 502,
  [ErrorCodes.SERVICE_UNAVAILABLE]: 503,
  [ErrorCodes.TIMEOUT]: 504,
  
  // Server
  [ErrorCodes.INTERNAL_SERVER_ERROR]: 500,
  [ErrorCodes.NOT_IMPLEMENTED]: 501,
  [ErrorCodes.BAD_GATEWAY]: 502,
  
  // Business logic
  [ErrorCodes.BUSINESS_RULE_VIOLATION]: 422,
  [ErrorCodes.OPERATION_NOT_ALLOWED]: 403,
  
  // File/Upload
  [ErrorCodes.FILE_TOO_LARGE]: 413,
  [ErrorCodes.INVALID_FILE_TYPE]: 415,
  [ErrorCodes.FILE_UPLOAD_ERROR]: 500,
  
  // Rate limiting
  [ErrorCodes.RATE_LIMIT_EXCEEDED]: 429,
  [ErrorCodes.TOO_MANY_REQUESTS]: 429
};

/**
 * Interface for error metadata
 */
interface ErrorMetadata {
  requestId?: string;
  [key: string]: any;
}

/**
 * Interface for serialized error response
 */
interface SerializedError {
  code: ErrorCodes;
  message: string;
  timestamp: string;
  requestId?: string;
  details?: ErrorMetadata;
  stack?: string;
}

/**
 * Custom application error class
 */
export class AppError extends Error {
  public readonly errorCode: ErrorCodes;
  public readonly httpStatus: number;
  public readonly timestamp: string;
  public readonly requestId?: string;
  public readonly metadata: ErrorMetadata;
  public readonly originalError: Error | null;

  constructor(
    message: string,
    errorCode: ErrorCodes,
    metadata: ErrorMetadata = {},
    originalError: Error | null = null
  ) {
    super(message);
    this.name = this.constructor.name;
    this.errorCode = errorCode;
    this.httpStatus = HttpStatusCodeMap[errorCode] || 500;
    this.timestamp = new Date().toISOString();
    this.requestId = metadata.requestId;
    this.metadata = metadata;
    this.originalError = originalError;
    
    // Use type assertion to handle the captureStackTrace method
    if ((Error as any).captureStackTrace) {
      (Error as any).captureStackTrace(this, this.constructor);
    }
  }
  
  toJSON(includeStack = false): { errors: SerializedError[] } {
    const error: SerializedError = {
      code: this.errorCode,
      message: this.message,
      timestamp: this.timestamp,
      requestId: this.requestId
    };
    
    if (Object.keys(this.metadata).length > 0) {
      error.details = this.metadata;
    }
    
    if (includeStack && this.stack) {
      error.stack = this.stack;
    }
    
    return {
      errors: [error]
    };
  }
}

/**
 * Factory methods for common error types
 */
export const ErrorFactory = {
  validation: (message: string, validationErrors: Record<string, any> = {}, metadata: ErrorMetadata = {}): AppError => {
    return new AppError(
      message || 'Validation failed',
      ErrorCodes.VALIDATION_ERROR,
      { ...metadata, validationErrors }
    );
  },
  
  notFound: (resource: string, identifier: string | number, metadata: ErrorMetadata = {}): AppError => {
    return new AppError(
      `${resource} not found with identifier: ${identifier}`,
      ErrorCodes.RESOURCE_NOT_FOUND,
      { ...metadata, resource, identifier }
    );
  },
  
  unauthorized: (message = 'Unauthorized', metadata: ErrorMetadata = {}): AppError => {
    return new AppError(
      message,
      ErrorCodes.UNAUTHORIZED,
      metadata
    );
  },
  
  forbidden: (message = 'Forbidden', metadata: ErrorMetadata = {}): AppError => {
    return new AppError(
      message,
      ErrorCodes.FORBIDDEN,
      metadata
    );
  },
  
  server: (message = 'Internal server error', originalError: Error | null = null, metadata: ErrorMetadata = {}): AppError => {
    return new AppError(
      message,
      ErrorCodes.INTERNAL_SERVER_ERROR,
      metadata,
      originalError
    );
  },
  
  database: (message = 'Database error', originalError: Error | null = null, metadata: ErrorMetadata = {}): AppError => {
    return new AppError(
      message,
      ErrorCodes.DATABASE_ERROR,
      metadata,
      originalError
    );
  },
  
  externalService: (service: string, message = 'External service error', originalError: Error | null = null, metadata: ErrorMetadata = {}): AppError => {
    return new AppError(
      `${service}: ${message}`,
      ErrorCodes.EXTERNAL_SERVICE_ERROR,
      { ...metadata, service },
      originalError
    );
  }
};

/**
 * Express middleware for handling errors
 * 
 * @param includeStack - Whether to include stack trace in response
 * @returns Express error handling middleware
 */
export const errorHandler = (includeStack = 'production') => {
  return (err: Error, req: Request, res: Response, next: NextFunction): void => {
    const requestId = (req as any).id || req.headers['x-request-id'];
    
    let appError: AppError;
    if (err instanceof AppError) {
      appError = err;
      if (requestId && !appError.requestId) {
        appError.metadata.requestId = requestId;
      }
    } else {
      appError = ErrorFactory.server(
        'An unexpected error occurred',
        err,
        { requestId }
      );
    }
    
    if (appError.httpStatus >= 500) {
      console.error('[ERROR]', {
        message: appError.message,
        errorCode: appError.errorCode,
        requestId: appError.requestId,
        stack: appError.stack,
        originalError: appError.originalError
      });
    } else {
      console.warn('[WARNING]', {
        message: appError.message,
        errorCode: appError.errorCode,
        requestId: appError.requestId,
        metadata: appError.metadata
      });
    }
    
    res.status(appError.httpStatus).json(appError.toJSON(true)); //// can also be appError.toJSON(false)
  };
};

/**
 * Async handler to wrap async route handlers and automatically catch errors
 * 
 * @param fn - Async route handler
 * @returns Wrapped route handler
 */
export const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};