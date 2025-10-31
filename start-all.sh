#!/bin/bash

# KoboFlow - Start All Services
# This script starts all components of the KoboFlow application

echo "🚀 Starting KoboFlow Application..."
echo "=================================="

# Function to check if a port is in use
check_port() {
    if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null ; then
        echo "⚠️  Port $1 is already in use"
        return 1
    else
        return 0
    fi
}

# Function to start a service in background
start_service() {
    local name=$1
    local command=$2
    local port=$3
    
    echo "Starting $name..."
    if check_port $port; then
        $command &
        echo "✅ $name started on port $port"
    else
        echo "❌ $name failed to start (port $port in use)"
    fi
}

# Kill any existing processes
echo "Cleaning up existing processes..."
pkill -f "next dev" 2>/dev/null || true
pkill -f "tsx watch" 2>/dev/null || true
sleep 2

# Start Frontend (Next.js)
echo ""
echo "📱 Starting Frontend..."
cd /root/KoboFlow/apps/web
npm run dev &
FRONTEND_PID=$!
echo "✅ Frontend started (PID: $FRONTEND_PID)"

# Wait a moment for frontend to start
sleep 3

# Start Relayer
echo ""
echo "⚡ Starting Relayer..."
cd /root/KoboFlow/apps/relayer
npm run dev &
RELAYER_PID=$!
echo "✅ Relayer started (PID: $RELAYER_PID)"

# Wait for services to start
echo ""
echo "⏳ Waiting for services to initialize..."
sleep 5

# Check service status
echo ""
echo "🔍 Checking service status..."

# Check Frontend
if curl -s http://localhost:3000 > /dev/null; then
    echo "✅ Frontend: http://localhost:3000"
else
    echo "❌ Frontend: Not responding"
fi

# Check Relayer
if curl -s http://localhost:3001/api/health > /dev/null; then
    echo "✅ Relayer: http://localhost:3001"
else
    echo "❌ Relayer: Not responding"
fi

echo ""
echo "🎉 KoboFlow Application Started!"
echo "=================================="
echo "📱 Frontend:  http://localhost:3000"
echo "⚡ Relayer:   http://localhost:1"
echo "📊 Database:  Supabase (configured)"
echo "⛓️  Blockchain: Celo Sepolia"
echo ""
echo "Press Ctrl+C to stop all services"

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Stopping KoboFlow services..."
    kill $FRONTEND_PID 2>/dev/null || true
    kill $RELAYER_PID 2>/dev/null || true
    pkill -f "next dev" 2>/dev/null || true
    pkill -f "tsx watch" 2>/dev/null || true
    echo "✅ All services stopped"
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

# Keep script running
wait
