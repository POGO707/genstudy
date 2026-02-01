# Gemini Smart Tutor AI - Backend

A production-grade, secure, scalable backend for an AI education platform with multi-agent orchestration.

## 🎯 Mission

Transform student questions into comprehensive learning experiences through:
- **5-Step AI Pipeline**: Analyze → Plan → Visualize → Teach → Verify
- **Multi-Modal Outputs**: Smart Notes, Mind Maps, Visuals, Video Lessons
- **Secure Architecture**: Privacy-first, scalable, production-ready

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT (React)                           │
└─────────────────────────────┬───────────────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────────┐
│                      API GATEWAY (Express)                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │
│  │   Rate      │  │     CORS    │  │   Auth      │             │
│  │   Limiter   │  │             │  │   Middleware│             │
│  └─────────────┘  └─────────────┘  └─────────────┘             │
└─────────────────────────────┬───────────────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────────┐
│                    JOB QUEUE SERVICE                             │
│              (Asynchronous Pipeline Processing)                  │
└─────────────────────────────┬───────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
┌───────▼──────┐  ┌──────────▼──────────┐  ┌──────▼──────┐
│   AGENT 1    │  │      AGENT 2        │  │   AGENT 3   │
│   Input      │  │   Problem Analyzer  │  │   Lesson    │
│  Validator   │  │   (Gemini Vision)   │  │   Planner   │
└───────┬──────┘  └──────────┬──────────┘  └──────┬──────┘
        │                    │                    │
        └────────────────────┼────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
┌───────▼──────┐  ┌──────────▼──────────┐  ┌──────▼──────┐
│   AGENT 4    │  │      AGENT 5        │  │   AGENT 6   │
│   Visual     │  │   Video Teacher     │  │   Quality   │
│  Generator   │  │   (Script + Video)  │  │   Control   │
└───────┬──────┘  └──────────┬──────────┘  └──────┬──────┘
        │                    │                    │
        └────────────────────┴────────────────────┘
                             │
┌─────────────────────────────▼───────────────────────────────────┐
│              FIREBASE (Firestore + Storage)                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │
│  │    Jobs     │  │    Users    │  │   Files     │             │
│  │   Collection│  │   Collection│  │   Storage   │             │
│  └─────────────┘  └─────────────┘  └─────────────┘             │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
gemini-backend/
├── src/
│   ├── agents/           # AI agent implementations
│   ├── api/              # API routes and controllers
│   ├── config/           # Configuration management
│   ├── middleware/       # Express middleware
│   ├── models/           # TypeScript type definitions
│   ├── services/         # Business logic services
│   │   ├── firebase.ts   # Firebase integration
│   │   ├── gemini.ts     # Gemini AI service
│   │   └── jobQueue.ts   # Job queue management
│   ├── utils/            # Utility functions
│   │   ├── errors.ts     # Custom error classes
│   │   └── logger.ts     # Winston logger
│   └── server.ts         # Main server entry
├── tests/                # Test files
├── scripts/              # Deployment scripts
├── docs/                 # Documentation
├── .env.example          # Environment template
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🚀 Quick Start (Windows)

### Prerequisites

1. **Node.js 20+** - [Download](https://nodejs.org/)
2. **Git** - [Download](https://git-scm.com/download/win)
3. **Google Cloud Account** - [Sign up](https://cloud.google.com/)
4. **Firebase Project** - [Create](https://console.firebase.google.com/)

### Step 1: Clone and Install

```powershell
# Clone the repository
git clone <repository-url>
cd gemini-backend

# Install dependencies
npm install
```

### Step 2: Configure Environment

```powershell
# Copy environment template
copy .env.example .env

# Edit .env with your credentials
notepad .env
```

### Step 3: Get API Keys

#### Google Gemini API Key
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Click "Create API Key"
3. Copy the key to `GEMINI_API_KEY`

#### Firebase Service Account
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Project Settings → Service Accounts
3. Click "Generate New Private Key"
4. Open the downloaded JSON file
5. Copy values to corresponding `.env` variables

### Step 4: Run Development Server

```powershell
# Start development server with hot reload
npm run dev

# Server will start on http://localhost:3000
```

### Step 5: Test the API

```powershell
# Health check
curl http://localhost:3000/api/health

# Create a lesson (text only)
curl -X POST http://localhost:3000/api/learn \
  -H "Content-Type: application/json" \
  -d '{"text": "Explain the Pythagorean theorem"}'

# Check status (replace JOB_ID with actual ID)
curl http://localhost:3000/api/status/JOB_ID

# Get result
curl http://localhost:3000/api/result/JOB_ID
```

---

## 📚 API Reference

### Endpoints

| Method | Endpoint | Description | Rate Limit |
|--------|----------|-------------|------------|
| GET | `/api/health` | Health check | None |
| POST | `/api/learn` | Create lesson | 20/hour |
| GET | `/api/status/:jobId` | Check status | 60/min |
| GET | `/api/result/:jobId` | Get result | 60/min |
| POST | `/api/cancel/:jobId` | Cancel job | 60/min |
| GET | `/api/user/me` | Get user | 60/min |
| GET | `/api/subjects` | List subjects | 60/min |

### POST /api/learn

Create a new lesson from text or image input.

**Request Body:**
```json
{
  "text": "Explain quantum entanglement",
  "subjectHint": "physics",
  "difficulty": "intermediate",
  "language": "en"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "jobId": "uuid-string",
    "status": "pending",
    "message": "Lesson generation started",
    "estimatedTimeSeconds": 120,
    "pollIntervalSeconds": 3
  }
}
```

### GET /api/status/:jobId

Check the current status of a lesson generation job.

**Response:**
```json
{
  "success": true,
  "data": {
    "jobId": "uuid-string",
    "status": "generating_visuals",
    "progress": 60,
    "currentStage": "visual_generator",
    "stages": [
      { "agent": "input_validator", "status": "completed" },
      { "agent": "problem_analyzer", "status": "completed" },
      { "agent": "lesson_planner", "status": "completed" },
      { "agent": "visual_generator", "status": "running" },
      { "agent": "video_teacher", "status": "pending" },
      { "agent": "quality_control", "status": "pending" }
    ]
  }
}
```

### GET /api/result/:jobId

Get the complete lesson result.

**Response:**
```json
{
  "success": true,
  "data": {
    "jobId": "uuid-string",
    "status": "completed",
    "output": {
      "notes": {
        "title": "Quantum Entanglement",
        "concepts": [...],
        "formulas": [...],
        "examples": [...]
      },
      "mindMap": { ... },
      "visuals": { ... },
      "video": { ... },
      "metadata": {
        "qualityScore": 0.92,
        "generatedAt": "2024-01-15T10:30:00Z"
      }
    }
  }
}
```

---

## 🔐 Security Checklist

- [x] API keys loaded from environment variables only
- [x] No AI keys exposed to frontend
- [x] File upload validation (type, size, content)
- [x] Rate limiting on all endpoints
- [x] CORS properly configured
- [x] Helmet security headers
- [x] Input sanitization
- [x] Error logging without user content
- [x] Authentication middleware
- [x] Request ID tracking

---

## 🚢 Deployment

### Vercel

```powershell
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Railway

```powershell
# Install Railway CLI
npm i -g @railway/cli

# Login and deploy
railway login
railway up
```

### Google Cloud Run

```powershell
# Build container
gcloud builds submit --tag gcr.io/PROJECT_ID/gemini-tutor-api

# Deploy
gcloud run deploy gemini-tutor-api \
  --image gcr.io/PROJECT_ID/gemini-tutor-api \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

---

## 🧪 Testing

```powershell
# Run tests
npm test

# Run with coverage
npm run test:coverage

# Lint code
npm run lint
```

---

## 📊 Monitoring

Logs are structured JSON in production. Key metrics:

- `job_created` - New lesson jobs
- `job_completed` - Successful completions
- `job_failed` - Failed jobs with error codes
- `ai_operation` - AI agent performance
- `api_request` - API usage patterns

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing`
5. Open Pull Request

---

## 📄 License

MIT License - see LICENSE file for details.

---

## 🆘 Support

- Documentation: `/api/docs`
- Issues: GitHub Issues
- Email: support@geminitutor.ai

---

**Built with ❤️ for learners everywhere.**
