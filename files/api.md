# ProposalForge AI — API Documentation

Base URL: `http://localhost:4000/api/v1`

All authenticated endpoints require:
```
Authorization: Bearer <JWT_TOKEN>
```

---

## Authentication

### POST /auth/register
Register a new user and organization.

**Body:**
```json
{
  "firstName": "Arjun",
  "lastName": "Sharma",
  "email": "arjun@company.com",
  "password": "SecurePass123!",
  "organizationName": "Acme Consulting"
}
```

**Response:**
```json
{
  "success": true,
  "token": "eyJ...",
  "refreshToken": "eyJ...",
  "user": { "id": "...", "email": "...", "role": "org_admin" }
}
```

### POST /auth/login
```json
{ "email": "...", "password": "..." }
```

### POST /auth/refresh
```json
{ "refreshToken": "eyJ..." }
```

### POST /auth/logout *(auth required)*
```json
{ "refreshToken": "eyJ..." }
```

### GET /auth/me *(auth required)*
Returns current user profile.

---

## Projects

### GET /projects *(auth)*
Query params: `page`, `limit`, `status`, `search`

### POST /projects *(auth)*
```json
{
  "name": "Digital Transformation 2025",
  "clientName": "Axis Bank",
  "documentType": "rfp",
  "industry": "banking_financial",
  "proposalTemplate": "accenture",
  "targetTimeline": "24 months",
  "budgetRange": { "min": 1000000, "max": 5000000, "currency": "USD" }
}
```

### GET /projects/:id *(auth)*
### PUT /projects/:id *(auth)*
### DELETE /projects/:id *(auth, admin)*
### GET /projects/stats *(auth)*

---

## Documents

### POST /documents/:projectId/upload *(auth)*
Multipart form upload. Field: `document` (PDF, DOCX, TXT, max 50MB).

### POST /documents/:projectId/text *(auth)*
```json
{ "text": "Your RFP or requirements text here..." }
```

---

## Agent Pipeline

### POST /agents/:projectId/run *(auth)*
Triggers the full 6-agent pipeline asynchronously.
Connect to WebSocket `project:<projectId>` room for real-time updates.

**Response:**
```json
{
  "success": true,
  "message": "Agent pipeline started. Connect to websocket for real-time updates.",
  "projectId": "..."
}
```

### POST /agents/:projectId/run/:agentName *(auth)*
Run a single agent. Valid names:
- `business_analyst_agent`
- `solution_architect_agent`
- `project_manager_agent`
- `cost_estimation_agent`
- `risk_analysis_agent`
- `proposal_writer_agent`

### GET /agents/:projectId/status *(auth)*
```json
{
  "status": "review",
  "agentRuns": [{ "agentName": "...", "status": "completed", "tokensUsed": 1234 }],
  "proposalScore": 92
}
```

### GET /agents/:projectId/outputs *(auth)*
Returns all agent outputs: requirements, architecture, wbs, costEstimate, risk, proposal.

---

## Proposals

### GET /proposals/:projectId *(auth)*
Returns latest proposal version.

### GET /proposals/:projectId/export/pdf *(auth)*
Downloads generated PDF. Returns binary `application/pdf`.

### PUT /proposals/:proposalId/approve *(auth)*
Marks proposal as approved.

### POST /proposals/:proposalId/comments *(auth)*
```json
{ "comment": "Please revise the executive summary.", "section": "executiveSummary" }
```

---

## Requirements

### GET /requirements/:projectId *(auth)*
Returns BRD, SRS, user stories, gap analysis.

### PUT /requirements/:projectId *(auth)*
Update requirements (manual editing).

---

## Users

### GET /users *(auth, admin)*
List all users in organization.

### PUT /users/profile *(auth)*
```json
{ "firstName": "...", "lastName": "...", "preferences": { "defaultTemplate": "accenture" } }
```

### PUT /users/:id/role *(auth, admin)*
```json
{ "role": "solution_architect" }
```

---

## Analytics

### GET /analytics/dashboard *(auth)*
Returns: status breakdown, monthly proposal trend, average quality score.

---

## WebSocket Events

Connect to: `ws://localhost:4000`

**Join project room:**
```js
socket.emit('join:project', projectId)
```

**Events received:**
| Event | Payload |
|-------|---------|
| `agent:progress` | `{ agent, message, progress, timestamp }` |
| `agent:started` | `{ agent, timestamp }` |
| `agent:completed` | `{ agent, success, tokensUsed, timestamp }` |
| `pipeline:started` | `{ projectId, totalAgents, timestamp }` |
| `pipeline:completed` | `{ projectId, success, totalTokensUsed, totalTimeMs }` |

---

## Error Responses

All errors follow:
```json
{
  "success": false,
  "message": "Descriptive error message"
}
```

| Code | Meaning |
|------|---------|
| 400 | Bad request / validation error |
| 401 | Unauthorized — token missing or invalid |
| 403 | Forbidden — insufficient role |
| 404 | Resource not found |
| 409 | Conflict (duplicate, already running) |
| 429 | Rate limit exceeded |
| 500 | Internal server error |
