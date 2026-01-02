# Health check script
echo "🏥 Checking system health..."

# Check if containers are running
echo ""
echo "📦 Container status:"
docker-compose -f docker-compose.prod.yml ps

# Check API health
echo ""
echo "🔌 API health check:"
API_URL=${1:-http://localhost:3000}
curl -s $API_URL/health | jq . || echo "❌ API not responding"

# Check frontend
echo ""
echo "🌐 Frontend health check:"
WEB_URL=${2:-http://localhost}
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" $WEB_URL/health)
if [ "$HTTP_CODE" = "200" ]; then
    echo "✅ Frontend is healthy"
else
    echo "❌ Frontend returned $HTTP_CODE"
fi

# Check database
echo ""
echo "🗄️  Database health check:"
docker-compose -f docker-compose.prod.yml exec -T postgres \
    pg_isready -U postgres || echo "❌ Database not responding"

# Check disk space
echo ""
echo "💾 Disk space:"
df -h | grep -E "(Filesystem|/$)"

# Check memory
echo ""
echo "🧠 Memory usage:"
free -h

echo ""
echo "✅ Health check complete"
