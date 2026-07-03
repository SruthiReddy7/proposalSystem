# ProposalForge AI — Architecture Diagrams

## 1. System Architecture

```mermaid
graph TB
    subgraph Client["Client Layer"]
        WEB[React + Vite Frontend]
        MOB[Mobile App<br/>React Native]
    end

    subgraph Gateway["API Gateway Layer"]
        NGINX[Nginx Reverse Proxy<br/>SSL · Rate Limit · CORS]
        LB[AWS ALB<br/>Load Balancer]
    end

    subgraph Backend["Backend Services — Node.js + Express"]
        AUTH[Auth Service<br/>JWT + RBAC]
        DOC[Document Service<br/>Upload + OCR]
        AGENT[AI Agent Service<br/>LangChain + CrewAI]
        PROP[Proposal Service<br/>CRUD + PDF]
        ANAL[Analytics Service]
        NOTIF[Notification Service]
    end

    subgraph AI["AI Agent Pipeline"]
        BA[Business Analyst<br/>Agent]
        SA[Solution Architect<br/>Agent]
        PM[Project Manager<br/>Agent]
        CE[Cost Estimation<br/>Agent]
        RA[Risk Analysis<br/>Agent]
        PW[Proposal Writer<br/>Agent]
        BA --> SA --> PM --> CE --> RA --> PW
    end

    subgraph Data["Data Layer"]
        MONGO[(MongoDB Atlas<br/>Primary DB)]
        REDIS[(Redis<br/>Cache + Queue)]
        S3[(AWS S3<br/>File Storage)]
        PINE[(Pinecone<br/>Vector DB)]
    end

    subgraph External["External APIs"]
        GPT[OpenAI GPT-4o]
        SES[AWS SES<br/>Email]
        TEXTRACT[AWS Textract<br/>OCR]
    end

    WEB & MOB --> NGINX --> LB
    LB --> AUTH & DOC & AGENT & PROP & ANAL
    AGENT --> AI
    AI --> GPT
    Backend --> MONGO & REDIS & S3 & PINE
    DOC --> TEXTRACT
    NOTIF --> SES
```

## 2. Agent Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant UI as React Frontend
    participant API as Express API
    participant Orch as Agent Orchestrator
    participant BA as Business Analyst Agent
    participant SA as Solution Architect Agent
    participant PM as Project Manager Agent
    participant CE as Cost Estimation Agent
    participant RA as Risk Analysis Agent
    participant PW as Proposal Writer Agent
    participant DB as MongoDB
    participant WS as WebSocket

    User->>UI: Upload RFP Document
    UI->>API: POST /documents/:id/upload
    API->>DB: Save rawDocumentText
    API-->>UI: Upload confirmed

    User->>UI: Click "Run Agents"
    UI->>API: POST /agents/:id/run
    API-->>UI: 200 Pipeline started (async)
    API->>Orch: runPipeline()

    Orch->>BA: process(requirements)
    BA->>WS: emit agent:progress
    WS-->>UI: Live progress update
    BA->>DB: Save Requirements (BRD+SRS)
    BA-->>Orch: AgentResult{success, data}

    Orch->>SA: process(requirements, baOutput)
    SA->>WS: emit agent:progress
    SA->>DB: Save Architecture
    SA-->>Orch: AgentResult

    Orch->>PM: process(requirements, saOutput)
    PM->>DB: Save WBS + Timeline
    PM-->>Orch: AgentResult

    Orch->>CE: process(requirements, pmOutput)
    CE->>DB: Save CostEstimate
    CE-->>Orch: AgentResult

    Orch->>RA: process(requirements, allOutputs)
    RA->>DB: Save Risk Register
    RA-->>Orch: AgentResult

    Orch->>PW: process(requirements, allOutputs)
    PW->>DB: Save Proposal
    PW-->>Orch: AgentResult

    Orch->>WS: emit pipeline:completed
    WS-->>UI: Pipeline done!
    UI->>User: Show Proposal Preview
```

## 3. Database ER Diagram

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ USERS : has
    ORGANIZATIONS ||--o{ PROJECTS : owns

    USERS ||--o{ PROJECTS : creates
    PROJECTS ||--|| REQUIREMENTS : has
    PROJECTS ||--|| ARCHITECTURES : has
    PROJECTS ||--|| WBS : has
    PROJECTS ||--|| COST_ESTIMATES : has
    PROJECTS ||--|| RISKS : has
    PROJECTS ||--o{ PROPOSALS : generates

    ORGANIZATIONS {
        ObjectId _id
        string name
        string slug
        string plan
        object settings
        object usage
        boolean isActive
    }

    USERS {
        ObjectId _id
        string email
        string password
        string firstName
        string lastName
        string role
        ObjectId organizationId
        boolean isActive
        date lastLoginAt
    }

    PROJECTS {
        ObjectId _id
        string name
        string clientName
        string documentType
        string industry
        string status
        string rawDocumentText
        array agentRuns
        number proposalScore
        ObjectId organizationId
        ObjectId createdBy
    }

    REQUIREMENTS {
        ObjectId _id
        ObjectId projectId
        object brd
        object srs
        array userStories
        array gapAnalysis
        number tokensUsed
    }

    PROPOSALS {
        ObjectId _id
        ObjectId projectId
        number version
        string status
        object sections
        object qualityScore
        string pdfUrl
        date approvedAt
    }
```

## 4. Deployment Architecture (AWS)

```mermaid
graph TB
    subgraph Internet
        USER[Users / Browsers]
        CDN[CloudFront CDN]
    end

    subgraph AWS["AWS ap-south-1 (Mumbai)"]
        subgraph VPC["VPC — 10.0.0.0/16"]
            subgraph Public["Public Subnets"]
                ALB[Application Load Balancer]
                NAT[NAT Gateway]
            end

            subgraph Private["Private Subnets — EKS"]
                subgraph EKS["EKS Cluster (Kubernetes)"]
                    FE[Frontend Pods<br/>2x replicas]
                    BE[Backend Pods<br/>3x replicas]
                    WS[WebSocket Pods<br/>2x replicas]
                end
            end

            subgraph Data["Data Subnets"]
                MONGO[MongoDB Atlas<br/>M30 Cluster]
                REDIS[ElastiCache Redis<br/>r7g.medium]
            end
        end

        S3[S3 Bucket<br/>Documents + PDFs]
        SES[SES<br/>Transactional Email]
        TEXTRACT[Textract<br/>OCR Processing]
        SM[Secrets Manager<br/>API Keys]
        CW[CloudWatch<br/>Logs + Metrics]
        WAF[AWS WAF<br/>DDoS Protection]
    end

    USER --> CDN --> WAF --> ALB
    ALB --> FE & BE & WS
    BE --> MONGO & REDIS & S3
    BE --> TEXTRACT & SES & SM
    EKS --> CW
```
