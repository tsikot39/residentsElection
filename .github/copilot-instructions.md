# Resident Doctors Election App - Project Instructions

## Project Overview
Full-stack application for managing resident doctor elections with secure voting system.

## Tech Stack
- **Frontend**: Vite, React, TypeScript, Tailwind CSS, shadcn/ui, Zod, Lucide React
- **Backend**: Node.js, Fastify, TypeScript, PostgreSQL, Prisma ORM
- **Architecture**: Monorepo structure with npm workspaces

## Features Implemented
✅ User authentication (register, login, JWT)
✅ Role-based access control (voter, candidate, admin)
✅ Candidate registration and profile management
✅ Secure voting system (one vote per user)
✅ Live election results with vote counting
✅ Responsive UI with Tailwind CSS and shadcn/ui
✅ Type-safe API with Zod validation
✅ PostgreSQL database with Prisma ORM
✅ Database migrations and seeding

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start PostgreSQL:**
   ```bash
   docker-compose up -d
   ```

3. **Setup database:**
   ```bash
   cd server
   npx prisma migrate dev
   npm run db:seed
   ```

4. **Start development servers:**
   ```bash
   npm run dev
   ```

5. **Access the application:**
   - Frontend: http://localhost:5173
   - Backend: http://localhost:3000

## Sample Credentials
- Admin: admin@hospital.com / admin123
- Voter: john.doe@hospital.com / password123
- Candidate: alice.johnson@hospital.com / password123

## Development Notes
- Frontend uses React Router for navigation
- Authentication is handled via JWT tokens
- All API requests go through axios interceptors
- Database schema is defined in Prisma
- Form validation uses Zod schemas on both client and server

