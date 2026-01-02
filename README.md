# Resident Doctors Election App

A production-ready, full-stack application for managing resident doctor elections with support for both standard and ranked-choice voting.

## ✨ Features

### Core Functionality
- 🔐 **Secure Authentication** - JWT-based auth with 2FA support
- 🗳️ **Dual Voting Systems** - Standard and Instant Runoff Voting (IRV)
- 👥 **Candidate Management** - Profile creation with media uploads
- 📊 **Real-time Results** - Live vote counting with analytics
- 👨‍💼 **Admin Dashboard** - Complete election management
- 📱 **Responsive Design** - Works on all devices
- 📧 **Email Notifications** - Automated reminders and updates
- 🔍 **Audit Logging** - Complete activity tracking
- 🎯 **Voter Eligibility** - Department and year-based rules
- 📋 **Election Templates** - Quick setup for common elections
- 🔒 **Production Security** - Rate limiting, CSRF, security headers

## Tech Stack

### Frontend
- **Vite** - Fast build tool and dev server
- **React** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Utility-first styling
- **shadcn/ui** - High-quality UI components
- **Zod** - Schema validation
- **Lucide React** - Beautiful icons

### Backend
- **Node.js** - Runtime environment
- **Fastify** - Fast web framework
- **TypeScript** - Type safety
- **PostgreSQL** - Relational database
- **Prisma** - Type-safe ORM
- **Resend** - Email delivery service
- **Cloudinary** - Media storage and optimization
- **node-cron** - Automated task scheduling
- **Helmet** - Security headers
- **JWT** - Token-based authentication

## Project Structure

```
resident-doctors-election/
├── client/                 # Frontend application
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   ├── lib/           # Utilities and helpers
│   │   ├── hooks/         # Custom React hooks
│   │   └── types/         # TypeScript types
│   └── public/            # Static assets
├── server/                # Backend application
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── services/      # Business logic
│   │   ├── db/            # Database connection
│   │   ├── middleware/    # Custom middleware
│   │   └── types/         # TypeScript types
│   └── prisma/            # Database schema
└── package.json           # Root package.json
```

## Getting Started

### Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- PostgreSQL >= 14

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd resident-doctors-election
```

2. Install dependencies
```bash
npm install
```

3. Setup environment variables

**Client** (`client/.env`)
```env
VITE_API_URL=http://localhost:3000
```

**Server** (`server/.env`)
```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/election_db

# Authentication
JWT_SECRET=your-secret-key-min-32-chars
JWT_EXPIRES_IN=24h

# Server
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# Email (Resend)
RESEND_API_KEY=your-resend-api-key
EMAIL_FROM=noreply@yourdomain.com

# File Storage (Cloudinary)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Security (Optional)
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW=60000
```

4. Setup database
```bash
cd server
npm run db:migrate
npm run db:seed
```

5. Start development servers
```bash
# From root directory
npm run dev
```

This will start:
- Frontend: http://localhost:5173
- Backend: http://localhost:3000
- API Docs: http://localhost:3000/docs

## 📝 Sample Credentials

After seeding the database, you can login with:

- **Admin**: admin@hospital.com / admin123
- **Voter**: john.doe@hospital.com / password123
- **Candidate**: alice.johnson@hospital.com / password123

## Available Scripts

### Root Directory
- `npm run dev` - Start both client and server in development mode
- `npm run dev:client` - Start only the client
- `npm run dev:server` - Start only the server
- `npm run build` - Build both applications for production
- `npm start` - Start the production server

### Server Scripts
- `npm test` - Run unit tests with Vitest
- `npm run test:ui` - Run tests with interactive UI
- `npm run test:coverage` - Generate code coverage report
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed database with sample data
- `npm run db:studio` - Open Prisma Studio

### Client Scripts
- `npm run test:e2e` - Run E2E tests with Playwright
- `npm run test:e2e:ui` - Run E2E tests with interactive UI
- `npm run test:e2e:report` - View E2E test report
- `npm run lint` - Lint code with ESLint
- `npm run build` - Build for production

## 🧪 Testing

### Unit Tests
Unit tests are written with Vitest for critical business logic:
```bash
cd server
npm test
```

View interactive test UI:
```bash
npm run test:ui
```

Generate coverage report:
```bash
npm run test:coverage
```

### End-to-End Tests
E2E tests use Playwright to test user flows:
```bash
cd client
npm run test:e2e
```

Run with UI for debugging:
```bash
npm run test:e2e:ui
```

### Load Testing
Load tests use k6 to simulate high traffic:
```bash
cd server/load-tests

# Basic load test (20-100 users)
k6 run vote-load-test.js

# Stress test (100-500 users)
k6 run stress-test.js

# Ranked voting specific
k6 run ranked-voting-load-test.js
```

See [load-tests/README.md](server/load-tests/README.md) for details.

## Database Schema

### Core Tables

#### Users
- `id` - UUID primary key
- `email` - Unique email address
- `password` - Bcrypt hashed password
- `role` - VOTER | CANDIDATE | ADMIN
- `name`, `department`, `yearOfResidency`
- `twoFactorEnabled`, `twoFactorSecret`
- `emailVerified`, `verificationToken`

#### Elections
- `id` - UUID primary key
- `title`, `description`
- `startDate`, `endDate`
- `status` - DRAFT | ACTIVE | COMPLETED
- `votingType` - STANDARD | RANKED_CHOICE
- `maxRankings` - For ranked-choice elections
- `allowedDepartments`, `allowedYears` - Eligibility rules

#### Positions
- `id` - UUID primary key
- `electionId` - Foreign key
- `title`, `description`
- `maxWinners` - Number of seats

#### Candidates
- `id` - UUID primary key
- `userId`, `positionId` - Foreign keys
- `manifesto`, `photoUrl`
- `approved`, `approvedBy`

#### Votes (Standard)
- `id` - UUID primary key
- `electionId`, `positionId`, `candidateId`, `voterId`
- Unique constraint on (electionId, positionId, voterId)

#### RankedVotes
- `id` - UUID primary key
- `electionId`, `positionId`, `voterId`, `candidateId`
- `rank` - 1, 2, 3, etc.
- Unique constraint on (electionId, positionId, voterId, rank)

#### AuditLogs
- `id` - UUID primary key
- `userId`, `action`, `entityType`, `entityId`
- `details`, `ipAddress`, `timestamp`

See [server/prisma/schema.prisma](server/prisma/schema.prisma) for complete schema.

## Security Features

- **Authentication**: JWT tokens with httpOnly cookies, 2FA support
- **Password Security**: Bcrypt hashing (10+ rounds), complexity requirements
- **Input Validation**: Zod schemas on all inputs, server-side validation
- **SQL Injection**: Prevented by Prisma ORM parameterized queries
- **XSS Protection**: Input sanitization, CSP headers
- **CSRF Protection**: SameSite cookies, CSRF tokens
- **Rate Limiting**: Per-IP and per-user limits on sensitive endpoints
- **Security Headers**: Helmet.js (HSTS, X-Frame-Options, etc.)
- **File Upload**: Type validation, size limits, Cloudinary storage
- **Audit Logging**: All critical actions tracked with IP and timestamp
- **Email Verification**: Required before voting
- **Production Ready**: Environment validation, error handling

See [SECURITY.md](SECURITY.md) for complete security audit checklist.

## 📡 API Documentation

Interactive API documentation is available when the server is running:

**Swagger UI**: http://localhost:3000/docs

The API includes:
- Authentication endpoints (login, register, 2FA)
- Election management (CRUD, results)
- Voting endpoints (standard and ranked-choice)
- Candidate registration and profiles
- Admin analytics and audit logs

All endpoints require JWT authentication (except public routes like login/register).

## 🚀 Deployment

### Docker Deployment

1. Build and run with Docker Compose:
```bash
docker-compose up -d
```

This starts:
- PostgreSQL database
- Backend server
- Frontend (via nginx)

2. Access the application:
- Frontend: http://localhost
- API: http://localhost/api
- API Docs: http://localhost/api/docs

### Manual Deployment

#### Database Setup
```bash
# Create production database
createdb election_db_prod

# Set DATABASE_URL in .env
export DATABASE_URL="postgresql://user:pass@host:5432/election_db_prod"

# Run migrations
cd server
npx prisma migrate deploy
```

#### Build Applications
```bash
# Build frontend
cd client
npm run build

# Build backend
cd ../server
npm run build
```

#### Start Production Server
```bash
cd server
npm start
```

### Environment Variables for Production

Set these in your hosting environment:

```env
# Database (use connection pooling URL)
DATABASE_URL=postgresql://user:pass@host:5432/db?pool_timeout=0

# Security
NODE_ENV=production
JWT_SECRET=<strong-random-secret-min-32-chars>
FRONTEND_URL=https://yourdomain.com

# Email
RESEND_API_KEY=<your-key>
EMAIL_FROM=noreply@yourdomain.com

# Storage
CLOUDINARY_CLOUD_NAME=<your-cloud>
CLOUDINARY_API_KEY=<your-key>
CLOUDINARY_API_SECRET=<your-secret>

# Optional
RATE_LIMIT_MAX=100
```

### Recommended Hosting

- **Frontend**: Vercel, Netlify, Cloudflare Pages
- **Backend**: Railway, Render, Fly.io, AWS ECS
- **Database**: Neon, Supabase, AWS RDS, Railway
- **Email**: Resend (included), SendGrid, AWS SES
- **Storage**: Cloudinary (included), AWS S3

See deployment guides in [docs/deployment](docs/deployment) for provider-specific instructions.

## Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Write tests for your changes
4. Ensure all tests pass (`npm test` and `npm run test:e2e`)
5. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
6. Push to the branch (`git push origin feature/AmazingFeature`)
7. Open a Pull Request

### Code Style
- Use TypeScript for all new code
- Follow existing ESLint configuration
- Write unit tests for business logic
- Add E2E tests for user-facing features
- Update documentation as needed

## 📚 Documentation

- [API Documentation](http://localhost:3000/docs) - Swagger UI (when running)
- [Security Audit](SECURITY.md) - Security checklist and best practices
- [Load Testing Guide](server/load-tests/README.md) - Performance testing
- [Database Schema](server/prisma/schema.prisma) - Prisma schema

## 🎯 Roadmap

Future enhancements to consider:
- [ ] Mobile app (React Native)
- [ ] Real-time notifications (WebSocket)
- [ ] Advanced analytics dashboards
- [ ] Multi-language support (i18n)
- [ ] Blockchain-based vote verification
- [ ] Accessibility improvements (WCAG 2.1)
- [ ] Dark mode support

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Support

For issues and questions:
- Open a GitHub issue
- Check existing documentation
- Review [SECURITY.md](SECURITY.md) for security concerns

## 🙏 Acknowledgments

- Built with [Fastify](https://www.fastify.io/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Icons from [Lucide](https://lucide.dev/)
- Email service by [Resend](https://resend.com/)
- Media storage by [Cloudinary](https://cloudinary.com/)
