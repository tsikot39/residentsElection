# Deployment script
echo "🚀 Deploying Residents Election System..."

# Stop existing containers
echo "⏸️  Stopping existing containers..."
docker-compose -f docker-compose.prod.yml down

# Pull latest changes (if using git)
if [ -d .git ]; then
    echo "📥 Pulling latest changes..."
    git pull origin main
fi

# Build images
echo "🔨 Building images..."
docker-compose -f docker-compose.prod.yml build --no-cache

# Start services
echo "▶️  Starting services..."
docker-compose -f docker-compose.prod.yml up -d

# Wait for services to be ready
echo "⏳ Waiting for services to start..."
sleep 10

# Check health
echo "🏥 Checking service health..."
docker-compose -f docker-compose.prod.yml ps

# Show logs
echo ""
echo "📋 Recent logs:"
docker-compose -f docker-compose.prod.yml logs --tail=50

echo ""
echo "✅ Deployment complete!"
echo ""
echo "Services:"
echo "  - Frontend: http://localhost (or your domain)"
echo "  - API: http://localhost:3000"
echo "  - Database: localhost:5432"
echo ""
echo "To view live logs:"
echo "  docker-compose -f docker-compose.prod.yml logs -f"
