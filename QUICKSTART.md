# 🚀 Quick Start Guide

## Start Development Environment (Fastest Way)

### 1. Start PostgreSQL Database
```bash
docker-compose up -d
```

### 2. Setup Database Schema
```bash
cd server
npx prisma migrate dev --name init
npm run db:seed
```

### 3. Start Both Servers
```bash
cd ..
npm run dev
```

### 4. Access the Application
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:3000

## Login Credentials

### Admin Account
- Email: `admin@hospital.com`
- Password: `admin123`

### Sample Voter
- Email: `john.doe@hospital.com`
- Password: `password123`

### Sample Candidates
- Email: `alice.johnson@hospital.com`
- Password: `password123`

## Key Features to Test

1. **Registration**: Create a new account at `/register`
2. **Login**: Sign in with any of the credentials above
3. **View Candidates**: Browse all registered candidates
4. **Cast Vote**: Vote for your preferred candidate (one vote per user)
5. **View Results**: See live election results with vote counts

## Stopping the Application

Press `Ctrl+C` in the terminal to stop the development servers.

To stop PostgreSQL:
```bash
docker-compose down
```

## Need Help?

- Full documentation: See [README.md](README.md)
- Setup guide: See [SETUP.md](SETUP.md)
- Issues? Check the Troubleshooting section in SETUP.md
