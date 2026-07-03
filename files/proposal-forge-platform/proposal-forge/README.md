# ProposalForge AI — Multi-Agent Presales & Proposal Generation Platform

Enterprise-grade platform that converts client RFP/RFI documents into professional consulting proposals using a 6-agent AI pipeline.

## Architecture

```
Client (React + Vite + TS) → API Gateway (Express) → Agent Orchestrator (LangChain/CrewAI-style)
                                      ↓
                              MongoDB Atlas + Redis + S3
                                      ↓
                              GPT-4o via OpenAI API
```

## Agents

| Agent | Responsibility | Output |
|-------|---------------|--------|
| Business Analyst | BRD, SRS, User Stories | Functional & Non-Functional Requirements |
| Solution Architect | Tech Stack, Architecture | System Design, API Contracts, DB Schema |
| Project Manager | WBS, Sprints, Milestones | Timeline, Resource Plan |
| Cost Estimation | Effort, Budget | Cost Breakdown, ROI |
| Risk Analysis | Risk Identification | Risk Matrix, Mitigation Plan |
| Proposal Writer | Compile & Generate | Final Proposal PDF |

## Tech Stack

- **Frontend**: React 18, Vite, TypeScript, TailwindCSS, Shadcn UI, Zustand
- **Backend**: Node.js 20, Express, TypeScript, LangChain, JWT
- **Database**: MongoDB Atlas, Redis (cache/queues)
- **AI**: OpenAI GPT-4o, LangChain, Pinecone (vector DB)
- **Storage**: AWS S3 (documents, generated PDFs)
- **Infra**: Docker, AWS EKS, Terraform

## Quick Start

```bash
# Clone and install
git clone https://github.com/your-org/proposal-forge
cd proposal-forge

# Backend
cd backend
cp .env.example .env  # Fill in your keys
npm install
npm run dev

# Frontend
cd ../frontend
cp .env.example .env
npm install
npm run dev
```

## Docker (Full Stack)

```bash
cp .env.example .env
docker-compose up --build
```

Access at: http://localhost:3000

## Environment Variables

See `.env.example` for required configuration.

## Project Structure

```
proposal-forge/
├── frontend/          # React + Vite frontend
├── backend/           # Node.js + Express backend
│   ├── src/agents/    # 6 AI agents
│   ├── src/models/    # MongoDB schemas
│   ├── src/routes/    # REST API routes
│   ├── src/services/  # Business logic
│   └── src/prompts/   # LangChain prompt templates
├── docker/            # Docker configs
├── docs/              # Architecture diagrams
└── scripts/           # Deployment scripts
```

## API Documentation

Base URL: `http://localhost:4000/api/v1`

See `/docs/api.md` for full REST API reference.
