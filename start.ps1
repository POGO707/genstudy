# Startup script for Gemini Smart Tutor

Write-Host "🚀 Starting Gemini Smart Tutor..." -ForegroundColor Cyan

# Start Backend
Write-Host "📦 Starting Backend..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd gemini-backend; npm install; npm run dev" -WindowStyle Normal

# Start Frontend
Write-Host "🎨 Starting Frontend..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd app; npm install; npm run dev" -WindowStyle Normal

Write-Host "✅ Both servers are starting in separate windows." -ForegroundColor Cyan
Write-Host "Backend: http://localhost:3000" -ForegroundColor Yellow
Write-Host "Frontend: Check the frontend terminal for the URL (usually http://localhost:5173)" -ForegroundColor Yellow
