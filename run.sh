#!/bin/bash

# KoboFlow - Simple Start Script
echo "🚀 Starting KoboFlow Application..."

# Kill existing processes
echo "Cleaning up..."
pkill -f "next dev" 2>/dev/null || true
pkill -f "tsx watch" 2>/dev/null || true
sleep 2

# Start Frontend
echo "📱 Starting Frontend (port 3000)..."
cd /root/KoboFlow/apps/web
npm run dev &
FRONTEND_PID=$!

# Start Relayer
echo "⚡ Starting Relayer (port 3001)..."
cd /root/KoboFlow/apps/relayer
npm run dev &
RELAYER_PID=$!

# Wait for services
echo "⏳ Waiting for services to start..."
sleep 5

# Show status
echo ""
echo "🎉 KoboFlow is running!"
echo "📱 Frontend: http://localhost:3000"
echo "⚡ Relayer:  http://localhost:3001"
echo ""
echo "Press Ctrl+C to stop all services"

# Cleanup function
cleanup() {
    echo ""
    echo "🛑 Stopping services..."
    kill $FRONTEND_PID 2>/dev/null || true
    kill $RELAYER_PID 2>/dev/null || true
    pkill -f "next dev" 2>/dev/null || true
    pkill -f "tsx watch" 2>/dev/null || true
    echo "✅ Stopped"
    exit 0
}

trap cleanup SIGINT SIGTERM
wait
