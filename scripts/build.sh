# Build script for production
echo "Building Residents Election System..."

# Check if .env exists
if [ ! -f .env ]; then
    echo "Error: .env file not found"
    echo "Copy .env.production.example to .env and configure it first"
    exit 1
fi

# Load environment variables
set -a
source .env
set +a

# Validate required variables
REQUIRED_VARS="JWT_SECRET ENCRYPTION_KEY DATABASE_URL"
for var in $REQUIRED_VARS; do
    if [ -z "${!var}" ]; then
        echo "Error: $var is not set in .env"
        exit 1
    fi
done

echo "✅ Environment variables validated"

# Build with Docker Compose
echo "🐳 Building Docker images..."
docker-compose -f docker-compose.prod.yml build

if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
    echo ""
    echo "To start the application, run:"
    echo "  docker-compose -f docker-compose.prod.yml up -d"
    echo ""
    echo "To view logs:"
    echo "  docker-compose -f docker-compose.prod.yml logs -f"
else
    echo "❌ Build failed"
    exit 1
fi
