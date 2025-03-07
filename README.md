# Advanced Error Handler for Node.js

This package provides a comprehensive error handling system for Node.js backend applications. It includes standardized error structures, consistent error codes, and proper HTTP status code mapping.

## Features

- **Standardized Error Structure**: Consistent error format across your entire application
- **Error Classification**: Categorized error codes for different types of errors
- **HTTP Status Mapping**: Automatic mapping of application error codes to appropriate HTTP status codes
- **Request Tracking**: Support for request IDs to track errors across distributed systems
- **Detailed Metadata**: Ability to include additional context with each error
- **Original Error Preservation**: Wraps and preserves original errors for debugging
- **Environment-Aware Responses**: Configurable stack traces based on environment
- **Express Middleware**: Ready-to-use Express error handling middleware
- **Async Handler**: Utility to simplify async error handling in Express routes

## Installation

```bash
npm install advanced-error-handler
```

## Basic Usage

```typescript
import { ErrorFactory, errorHandler, asyncHandler } from './errorHandler';
import express, { Request, Response } from 'express';

interface User {
  id: string;
  // Add other user properties as needed
}

const app = express();

// Your routes
app.get('/users/:id', asyncHandler(async (req: Request, res: Response) => {
  const user: User | null = await findUser(req.params.id);
  
  if (!user) {
    // Use the error factory to create standardized errors
    throw ErrorFactory.notFound('User', req.params.id);
  }
  
  res.json(user);
}));

// Add the error handler middleware (should be last)
app.use(errorHandler());

app.listen(3000);
```

## Error Categories

The error handler provides several categories of errors with specific error codes:

- **Authentication & Authorization** (1000-1999)
- **Validation** (2000-2999)
- **Resource** (3000-3999)
- **Database** (4000-4999)
- **External Service** (5000-5999)
- **Server** (6000-6999)
- **Business Logic** (7000-7999)
- **File/Upload** (8000-8999)
- **Rate Limiting** (9000-9999)

## Error Factory

The `ErrorFactory` provides convenient methods for creating common types of errors:

```typescript
// Validation error
throw ErrorFactory.validation('Invalid input', { email: 'Must be a valid email' });

// Not found error
throw ErrorFactory.notFound('Product', productId);

// Unauthorized error
throw ErrorFactory.unauthorized('Invalid credentials');

// Forbidden error
throw ErrorFactory.forbidden('Insufficient permissions');

// Server error
throw ErrorFactory.server('Failed to process request', originalError);

// Database error
throw ErrorFactory.database('Query failed', dbError);

// External service error
throw ErrorFactory.externalService('PaymentAPI', 'Payment failed', paymentError);
```

## Custom Errors

You can also create custom errors using the `AppError` class directly:

```typescript
import { AppError, ErrorCodes } from './errorHandler';

interface CustomMetadata {
  customData: string;
}

throw new AppError<CustomMetadata>(
  'Custom error message',
  ErrorCodes.BUSINESS_RULE_VIOLATION,
  { customData: 'Additional context' },
  originalError
);
```

## Error Response Format

Errors are returned in a consistent JSON format:

```json
{
  "errors": [
    {
      "code": 3001,
      "message": "User not found with identifier: 123",
      "timestamp": "2023-04-01T12:34:56.789Z",
      "requestId": "req-123-456-789",
      "details": {
        "resource": "User",
        "identifier": "123"
      }
    }
  ]
}
```

## License

MIT