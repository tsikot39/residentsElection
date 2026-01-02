# Production Environment Setup Guide

## Quick Start

### 1. Install Dependencies

Ensure you have these installed:
- Node.js 20+
- Docker & Docker Compose
- Git

### 2. Get API Keys

#### Resend (Email Service)
1. Go to [resend.com](https://resend.com)
2. Sign up for free account (100 emails/day)
3. Create API key
4. Add to `.env`: `RESEND_API_KEY=re_xxx`

#### Cloudinary (File Storage)
1. Go to [cloudinary.com](https://cloudinary.com)
2. Sign up for free account (25GB storage)
3. Get credentials from dashboard
4. Add to `.env`:
   ```
   CLOUDINARY_CLOUD_NAME=xxx
   CLOUDINARY_API_KEY=xxx
   CLOUDINARY_API_SECRET=xxx
   ```

### 3. Generate Secrets

```bash
# Generate JWT Secret (32+ characters)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Generate Encryption Key (exactly 32 characters)
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

### 4. Configure Environment

```bash
cp .env.production.example .env
# Edit .env with your values
```

### 5. Deploy

```bash
# Make scripts executable
chmod +x scripts/*.sh

# Build and deploy
./scripts/deploy.sh
```

## Environment Variables Explained

### Required
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - For authentication tokens (min 32 chars)
- `ENCRYPTION_KEY` - For encrypting sensitive data (exactly 32 chars)

### Email (Optional but recommended)
- `RESEND_API_KEY` - Resend API key for sending emails
- `FROM_EMAIL` - Email address to send from (must be verified)
- `FROM_NAME` - Display name for emails

### File Storage (Optional)
- `CLOUDINARY_CLOUD_NAME` - Cloudinary cloud name
- `CLOUDINARY_API_KEY` - Cloudinary API key
- `CLOUDINARY_API_SECRET` - Cloudinary API secret

Without Cloudinary, files are stored locally (not recommended for production).

### Frontend
- `FRONTEND_URL` - Your frontend domain
- `VITE_API_URL` - API endpoint for frontend
- `VITE_WS_URL` - WebSocket endpoint

### Rate Limiting
- `RATE_LIMIT_MAX` - Max requests per window (default: 100)
- `RATE_LIMIT_WINDOW` - Time window in ms (default: 900000 = 15 min)

## Platform-Specific Guides

### Railway

```bash
# Install CLI
npm i -g @railway/cli

# Login
railway login

# Create project
railway init

# Add database
railway add -d postgres

# Set variables
railway variables set JWT_SECRET=xxx
railway variables set ENCRYPTION_KEY=xxx
# ... etc

# Deploy
railway up
```

### Render

1. Create Web Service (backend)
   - Build: `cd server && npm install && npx prisma generate && npm run build`
   - Start: `cd server && npx prisma migrate deploy && node dist/index.js`

2. Create Static Site (frontend)
   - Build: `cd client && npm install && npm run build`
   - Publish: `client/dist`

3. Create PostgreSQL database
   - Copy connection string to backend env vars

### Vercel (Frontend only)

```bash
# Install CLI
npm i -g vercel

# Deploy
cd client
vercel --prod
```

Then deploy backend separately on Railway/Render.

## Troubleshooting

### Emails not sending
- In development, emails log to console (expected)
- In production, check RESEND_API_KEY is set
- Verify domain on Resend dashboard
- Check Resend logs for errors

### File uploads failing
- Without Cloudinary: Files save locally (check disk space)
- With Cloudinary: Verify credentials
- Check file size limits (5MB default)

### Database connection errors
- Verify DATABASE_URL format
- Check database is running: `docker-compose ps`
- Test connection: `docker-compose exec postgres psql -U postgres`

### Rate limit errors
- Increase RATE_LIMIT_MAX if legitimate traffic
- Decrease RATE_LIMIT_WINDOW for stricter limits
- Restart server after changes

## Monitoring

### Logs
```bash
# All services
docker-compose -f docker-compose.prod.yml logs -f

# Specific service
docker-compose -f docker-compose.prod.yml logs -f server
```

### Health Check
```bash
./scripts/health-check.sh
```

### Database Backup
```bash
./scripts/backup.sh
```

Set up cron job for automated backups:
```bash
# Daily at 2 AM
0 2 * * * /path/to/scripts/backup.sh
```

## Security Checklist

- [ ] Changed all default passwords
- [ ] JWT_SECRET is 32+ characters
- [ ] ENCRYPTION_KEY is exactly 32 characters
- [ ] CORS configured for your domain only
- [ ] HTTPS enabled
- [ ] Rate limiting configured
- [ ] Database not publicly accessible
- [ ] Environment variables secured
- [ ] Regular backups scheduled

## Scaling

### Horizontal Scaling
- Add more server instances
- Use load balancer (nginx, HAProxy)
- Share session via Redis

### Database Optimization
- Enable connection pooling
- Add database indexes
- Consider read replicas

### CDN
- Use Cloudflare or CloudFront
- Cache static assets
- Enable image optimization

## Support

If you encounter issues:
1. Check logs: `docker-compose logs -f`
2. Verify environment variables
3. Test database connection
4. Check external services status (Resend, Cloudinary)
5. Review [DEPLOYMENT.md](DEPLOYMENT.md) for detailed guides
