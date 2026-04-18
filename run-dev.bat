@echo off
cd /d %~dp0

echo =========================
echo Checking ROOT dependencies...
echo =========================

if not exist "node_modules" (
    echo Installing ROOT dependencies...
    npm install --legacy-peer-deps
) else (
    echo Root OK
)

echo.
echo =========================
echo Checking FRONTEND dependencies...
echo =========================

if not exist "frontend\node_modules" (
    echo Installing FRONTEND dependencies...
    cd frontend
    npm install --legacy-peer-deps
    cd ..
) else (
    echo Frontend OK
)

echo.
echo =========================
echo Checking BACKEND dependencies...
echo =========================

if not exist "backend\node_modules" (
    echo Installing BACKEND dependencies...
    cd backend
    npm install --legacy-peer-deps
    cd ..
) else (
    echo Backend OK
)

echo.
echo =========================
echo Starting project...
echo =========================

npm run dev

pause