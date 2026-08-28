# Express API with JWT Authentication

Production-ready REST API built with TypeScript, Express, and JWT authentication. Includes user registration/login, JWT-protected endpoints, a Todo resource example, comprehensive tests, and OpenAPI documentation.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Environment

```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```
PORT=3000
JWT_SECRET=your-secure-secret-key
JWT_REFRESH_SECRET=your-refresh-secret-key
NODE_ENV=development
```

### 3. Run Development Server

```bash
npm run dev
```

Server starts at `http://localhost:3000`

### 4. Run Tests

```bash
npm test                # Run all tests
npm run test:cov        # Run with coverage report
```

### 5. Build for Production

```bash
npm run build
NODE_ENV=production node dist/index.js
```

## 📚 API Endpoints

### Health Check

```bash
curl http://localhost:3000/health
```

### Authentication Endpoints

**Register:**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"securePass123"}'
```

Response:
```json
{
  "id": "user_1234567890",
  "email": "user@example.com",
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc..."
}
```

**Login:**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"securePass123"}'
```

**Refresh Token:**
```bash
curl -X POST http://localhost:3000/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"eyJhbGc..."}'
```

### Protected Endpoints (Todos)

All todo endpoints require `Authorization: Bearer <accessToken>` header.

**Get all todos:**
```bash
curl http://localhost:3000/todos \
  -H "Authorization: Bearer eyJhbGc..."
```

**Get single todo:**
```bash
curl http://localhost:3000/todos/{id} \
  -H "Authorization: Bearer eyJhbGc..."
```

**Create todo:**
```bash
curl -X POST http://localhost:3000/todos \
  -H "Authorization: Bearer eyJhbGc..." \
  -H "Content-Type: application/json" \
  -d '{"title":"Buy groceries"}'
```

**Update todo:**
```bash
curl -X PUT http://localhost:3000/todos/{id} \
  -H "Authorization: Bearer eyJhbGc..." \
  -H "Content-Type: application/json" \
  -d '{"title":"Updated title","completed":true}'
```

**Delete todo:**
```bash
curl -X DELETE http://localhost:3000/todos/{id} \
  -H "Authorization: Bearer eyJhbGc..."
```

## 📖 API Documentation

OpenAPI/Swagger documentation available at:
```
http://localhost:3000/api-docs
```

## 🏗️ Project Structure

```
src/
├── config/
│   ├── env.ts              # Environment configuration
│   └── logger.ts           # Winston logger setup
├── types/
│   └── index.ts            # TypeScript interfaces
├── services/
│   ├── AuthService.ts      # Authentication logic
│   └── TodoService.ts      # Todo CRUD logic
├── middleware/
│   └── auth.ts             # JWT middleware & error handler
├── routes/
│   ├── auth.ts             # Auth endpoints
│   └── todos.ts            # Todo endpoints
├── swagger.ts              # OpenAPI specification
└── index.ts                # Application entry point

__tests__/
├── auth.test.ts            # Auth service tests
└── todos.test.ts           # Todo service tests
```

## 🔐 Authentication Flow

1. **Register**: POST `/auth/register` → receive `accessToken` + `refreshToken`
2. **Access Protected Resource**: Include `Authorization: Bearer {accessToken}` header
3. **Token Expires**: Use `refreshToken` at POST `/auth/refresh` to get new `accessToken`
4. **Token Validation**: `authenticateJWT` middleware verifies and extracts user info

## 🧪 Test Coverage

Coverage threshold: **70%+**, enforced by `jest.config.js`. Not yet measured — see
`EXPRESS_API_SUMMARY.md` for what has actually been verified.

Run tests with coverage:
```bash
npm run test:cov
```

**Test files:**
- `__tests__/auth.test.ts` — Auth service unit tests
- `__tests__/todos.test.ts` — Todo service unit tests

Coverage includes:
- User registration and login validation
- JWT token generation and verification
- Password hashing with bcrypt
- Todo CRUD operations with ownership isolation
- Error handling and edge cases

## 🛡️ Security Features

✅ **Password Hashing**: bcryptjs (10 salt rounds)  
✅ **JWT Tokens**: Signed with secret keys, expiration set  
✅ **CORS Protection**: Configurable origin whitelist  
✅ **Helmet**: HTTP headers security  
✅ **Input Validation**: Required fields checked  
✅ **User Isolation**: Todos scoped to user ID  
✅ **Error Messages**: Generic messages to prevent info leakage  

**Production Checklist:**
- [ ] Change `JWT_SECRET` and `JWT_REFRESH_SECRET` to strong random strings
- [ ] Set `NODE_ENV=production`
- [ ] Configure CORS origins properly
- [ ] Use a real database instead of in-memory Map
- [ ] Add rate limiting middleware
- [ ] Enable HTTPS
- [ ] Set up logging and monitoring
- [ ] Implement password complexity requirements
- [ ] Add email verification for registration
- [ ] Set up database backups

## 🚨 Error Responses

All errors return JSON with this structure:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "statusCode": 400
  }
}
```

Common error codes:
- `INVALID_INPUT` — Missing or invalid required fields
- `USER_EXISTS` — Email already registered
- `INVALID_CREDENTIALS` — Login: unknown email **or** wrong password. Deliberately
  identical in both cases: distinct codes would let a caller enumerate accounts.
- `INVALID_TOKEN` — JWT verification failed
- `NO_TOKEN` — Missing authorization header
- `NOT_FOUND` — Resource doesn't exist
- `INTERNAL_ERROR` — Server error (500)

## 📝 Environment Variables

```
NODE_ENV          # development | production
PORT              # Server port (default: 3000)
JWT_SECRET        # Access token signing key
JWT_EXPIRE        # Access token TTL (default: 1h)
JWT_REFRESH_SECRET # Refresh token signing key
JWT_REFRESH_EXPIRE # Refresh token TTL (default: 7d)
LOG_LEVEL         # debug | info | warn | error
```

## 🔄 Token Refresh Flow

```
1. User logs in → receives accessToken (short-lived) + refreshToken (long-lived)
2. accessToken expires
3. Client sends refreshToken to /auth/refresh
4. Server returns new accessToken
5. Client retries original request with new token
```

## 🐳 Docker Deployment

Build image:
```bash
docker build -t express-api .
```

Run container:
```bash
docker run -p 3000:3000 \
  -e PORT=3000 \
  -e JWT_SECRET=prod-secret \
  -e NODE_ENV=production \
  express-api
```

## 📦 Production Deployment

1. **Build**: `npm run build`
2. **Verify Tests**: `npm test`
3. **Check Coverage**: `npm run test:cov`
4. **Set Environment**: Create `.env` with production values
5. **Start Server**: `node dist/index.js`

Use process manager (PM2, systemd) or container orchestration (Docker, Kubernetes) for production.

## 🤝 Contributing

1. Write tests first (TDD)
2. Ensure tests pass: `npm test`
3. Check coverage: `npm run test:cov`
4. Build without errors: `npm run build`

## 📄 License

MIT
