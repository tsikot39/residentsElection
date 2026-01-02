# Setup Guide

## Prerequisites

Before starting, ensure you have:
- Node.js >= 18.0.0
- npm >= 9.0.0
- PostgreSQL >= 14 running locally or accessible remotely

## Quick Start

### 1. Install Dependencies

From the root directory:
```bash
npm install
```

This will install dependencies for both client and server.

### 2. Setup PostgreSQL Database

#### Option A: Local PostgreSQL
1. Install PostgreSQL on your machine
2. Create a database:
```sql
CREATE DATABASE election_db;
```

#### Option B: Docker (Recommended)
```bash
docker run --name postgres-election \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=election_db \
  -p 5432:5432 \
  -d postgres:14
```

### 3. Configure Environment Variables

The `.env` files are already created. Update them if needed:

**Server** (`server/.env`):
```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/election_db
JWT_SECRET=your-super-secret-jwt-key-change-in-production
PORT=3000
NODE_ENV=development
```

**Client** (`client/.env`):
```env
VITE_API_URL=http://localhost:3000
```

### 4. Run Database Migrations

```bash
cd server
npx prisma migrate dev --name init
```

### 5. Seed the Database

```bash
npm run db:seed
```

This creates sample users and candidates. Credentials will be displayed in the console.

### 6. Start Development Servers

From the root directory:
```bash
npm run dev
```

This starts both:
- Frontend: http://localhost:5173
- Backend: http://localhost:3000

## Sample Credentials

After seeding, you can login with:

**Admin:**
- Email: admin@hospital.com
- Password: admin123

**Voters:**
- Email: john.doe@hospital.com
- Password: password123

**Candidates:**
- Email: alice.johnson@hospital.com
- Password: password123

## Project Structure

```
resident-doctors-election/
├── client/                    # Frontend React app
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/           # Page components
│   │   ├── context/         # React context (auth)
│   │   ├── lib/            # Utilities
│   │   └── types/          # TypeScript types
│   └── package.json
├── server/                   # Backend Fastify server
│   ├── src/
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Auth middleware
│   │   ├── db/            # Database & Prisma
│   │   └── types/         # Schemas & types
│   ├── prisma/
│   │   └── schema.prisma  # Database schema
│   └── package.json
└── package.json             # Root package.json
```

## Available Scripts

### Root
- `npm run dev` - Start both client and server
- `npm run dev:client` - Start only frontend
- `npm run dev:server` - Start only backend
- `npm run build` - Build both applications

### Server
- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed database with sample data
- `npm run db:generate` - Generate Prisma client

### Client
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## Troubleshooting

### Database Connection Issues
1. Verify PostgreSQL is running
2. Check DATABASE_URL in `server/.env`
3. Ensure database exists

### Port Already in Use
- Frontend (5173): Check for other Vite projects
- Backend (3000): Check for other Node servers

### Prisma Issues
```bash
cd server
npx prisma generate
npx prisma migrate reset
npm run db:seed
```

## Next Steps

1. Customize the application for your needs
2. Update environment variables for production
3. Configure proper database backup
4. Set up CI/CD pipeline
5. Deploy to your preferred hosting platform
