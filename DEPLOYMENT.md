# Residents Election System - Deployment Guide

## 🚀 Quick Deployment Options

### Option 1: Docker Deployment (Recommended)

#### Prerequisites
- Docker and Docker Compose installed
- Domain name (optional but recommended for production)

#### Steps

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd ResidentsElection
   ```

2. **Configure environment variables**
   ```bash
   cp .env.production.example .env
   # Edit .env with your actual values
   ```

3. **Generate secure secrets**
   ```bash
   # JWT Secret (32+ characters)
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   
   # Encryption Key (exactly 32 characters)
   node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
   ```

4. **Build and run**
   ```bash
   docker-compose -f docker-compose.prod.yml up -d
   ```

5. **Check status**
   ```bash
   docker-compose -f docker-compose.prod.yml ps
   docker-compose -f docker-compose.prod.yml logs -f
   ```

6. **Access the application**
   - Frontend: http://localhost (or your domain)
   - API: http://localhost:3000
   - Health check: http://localhost:3000/health

---

### Option 2: Railway Deployment

Railway provides free hosting with PostgreSQL database included.

#### Steps

1. **Install Railway CLI**
   ```bash
   npm i -g @railway/cli
   railway login
   ```

2. **Create new project**
   ```bash
   railway init
   ```

3. **Add PostgreSQL**
   ```bash
   railway add -d postgres
   ```

4. **Set environment variables**
   ```bash
   railway variables set JWT_SECRET=<your-secret>
   railway variables set ENCRYPTION_KEY=<your-key>
   railway variables set RESEND_API_KEY=<your-resend-key>
   railway variables set FRONTEND_URL=<your-frontend-url>
   # ... add all required env vars
   ```

5. **Deploy server**
   ```bash
   cd server
   railway up
   ```

6. **Deploy client**
   ```bash
   cd ../client
   railway up
   ```

---

### Option 3: Render Deployment

Render offers free tier with automatic deployments from Git.

#### Backend (Node.js)

1. Go to [render.com](https://render.com) and create new Web Service
2. Connect your Git repository
3. Configure:
   - **Build Command**: `cd server && npm install && npx prisma generate && npm run build`
   - **Start Command**: `cd server && npx prisma migrate deploy && node dist/index.js`
   - **Environment**: Node
4. Add environment variables from `.env.production.example`
5. Deploy

#### Frontend (Static Site)

1. Create new Static Site on Render
2. Configure:
   - **Build Command**: `cd client && npm install && npm run build`
   - **Publish Directory**: `client/dist`
3. Add environment variables:
   - `VITE_API_URL`: Your backend URL
   - `VITE_WS_URL`: Your backend WebSocket URL
4. Deploy

#### Database

1. Create PostgreSQL database on Render
2. Copy the connection string
3. Add to backend environment variables as `DATABASE_URL`

---

### Option 4: Vercel (Frontend) + Railway/Render (Backend)

#### Frontend on Vercel

1. Go to [vercel.com](https://vercel.com)
2. Import Git repository
3. Configure:
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add environment variables:
   - `VITE_API_URL`
   - `VITE_WS_URL`
5. Deploy

#### Backend on Railway/Render
Follow Railway or Render instructions above for backend.

---

## 🔒 Production Checklist

### Security

- [ ] Change all default passwords
- [ ] Set strong JWT_SECRET (32+ characters)
- [ ] Set ENCRYPTION_KEY (exactly 32 characters)
- [ ] Configure CORS to only allow your frontend domain
- [ ] Enable HTTPS (most platforms do this automatically)
- [ ] Set secure cookie settings
- [ ] Review rate limiting settings

### Email Configuration

- [ ] Sign up for [Resend](https://resend.com) (free tier: 100 emails/day)
- [ ] Verify your domain
- [ ] Add RESEND_API_KEY to environment
- [ ] Set FROM_EMAIL to your verified domain
- [ ] Test email sending

### File Storage

- [ ] Sign up for [Cloudinary](https://cloudinary.com) (free tier: 25GB)
- [ ] Get API credentials
- [ ] Add Cloudinary environment variables
- [ ] Test file uploads

### Database

- [ ] Run migrations: `npx prisma migrate deploy`
- [ ] Create admin user
- [ ] Set up automated backups
- [ ] Configure connection pooling if needed

### Monitoring

- [ ] Set up error tracking (Sentry, LogRocket)
- [ ] Configure logging
- [ ] Set up uptime monitoring
- [ ] Monitor rate limits and adjust if needed

---

## 📊 Post-Deployment

### Create Admin User

```bash
# SSH into your server or use Prisma Studio
npx prisma studio

# Or via SQL
psql $DATABASE_URL
UPDATE users SET role = 'ADMIN' WHERE email = 'your-admin@email.com';
```

### Verify Functionality

1. **Registration**: Create new user account
2. **Email**: Check verification email arrives
3. **Login**: Test authentication
4. **Elections**: Create election as admin
5. **Candidates**: Register as candidate
6. **Voting**: Cast votes
7. **Results**: View live results
8. **Reminders**: Check automated reminders (wait for cron or trigger manually)

---

## 🛠️ Maintenance

### Database Backups

```bash
# Automated backup script
#!/bin/bash
BACKUP_DIR=/backups
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump $DATABASE_URL > $BACKUP_DIR/backup_$DATE.sql
```

### Update Deployment

```bash
# Pull latest changes
git pull origin main

# Rebuild and restart
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d --build
```

### View Logs

```bash
# Docker
docker-compose -f docker-compose.prod.yml logs -f server
docker-compose -f docker-compose.prod.yml logs -f client

# Railway
railway logs

# Render
# Use web dashboard
```

---

## 🆘 Troubleshooting

### Database Connection Issues
- Verify DATABASE_URL format
- Check database is running
- Verify network connectivity

### Email Not Sending
- Check RESEND_API_KEY is set
- Verify domain is verified on Resend
- Check Resend dashboard for errors
- In dev mode, emails log to console

### File Upload Fails
- Check Cloudinary credentials
- Verify file size limits
- Check disk space (local storage)
- Review error logs

### Rate Limiting Too Strict
- Adjust RATE_LIMIT_MAX and RATE_LIMIT_WINDOW
- Restart server after changes

---

## 📱 Mobile & PWA

To enable Progressive Web App features:

1. Add `manifest.json` to client/public
2. Configure service worker
3. Add icons in various sizes
4. Deploy and test on mobile devices

---

## 🌐 Custom Domain

### Vercel
1. Go to Project Settings > Domains
2. Add your domain
3. Configure DNS records as instructed

### Railway/Render
1. Go to Settings > Custom Domain
2. Add your domain
3. Update DNS records (CNAME or A record)

### SSL Certificate
Most platforms automatically provision SSL certificates. If manual setup needed:
- Use Let's Encrypt for free SSL
- Configure nginx/caddy with certbot

---

## 📈 Scaling Considerations

### Database
- Enable connection pooling (PgBouncer)
- Add read replicas for heavy read workloads
- Consider managed database services

### Backend
- Horizontal scaling: Multiple server instances
- Load balancer (nginx, HAProxy)
- Redis for session management

### Frontend
- CDN for static assets (Cloudflare, AWS CloudFront)
- Edge caching
- Image optimization via Cloudinary transformations

---

## 🎯 Production URLs

- Frontend: `https://yourdomain.com`
- API: `https://api.yourdomain.com`
- WebSocket: `wss://api.yourdomain.com/ws`
- Database: (internal only, not publicly accessible)

---

## 💡 Support

For issues or questions:
1. Check server logs
2. Review environment variables
3. Test in development mode first
4. Check database connectivity
5. Verify external services (Resend, Cloudinary) are working
