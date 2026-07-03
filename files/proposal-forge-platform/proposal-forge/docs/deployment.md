# ProposalForge AI — Deployment Guide

## Prerequisites

- Docker 24+ and Docker Compose 2.20+
- Node.js 20+ and npm 10+
- AWS CLI configured (`aws configure`)
- kubectl and eksctl installed
- Terraform 1.7+ (for IaC)
- OpenAI API key

---

## Option 1: Local Development (Fastest)

```bash
# 1. Clone the repository
git clone https://github.com/your-org/proposal-forge
cd proposal-forge

# 2. Set environment variables
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY at minimum

# 3. Install backend dependencies
cd backend && npm install && cd ..

# 4. Install frontend dependencies
cd frontend && npm install && cd ..

# 5. Start MongoDB and Redis via Docker
docker-compose up mongo redis -d

# 6. Run database seed
cd backend && npm run db:seed && cd ..

# 7. Start backend
cd backend && npm run dev &

# 8. Start frontend
cd frontend && npm run dev

# Access at http://localhost:3000
# Demo: demo@proposalforge.ai / Demo1234!
```

---

## Option 2: Docker Compose (Full Stack)

```bash
# 1. Set environment variables
cp .env.example .env
# Required: OPENAI_API_KEY
# Optional: AWS keys for S3 upload

# 2. Build and start all services
docker-compose up --build -d

# 3. Seed the database
docker-compose exec backend node dist/scripts/seed.js

# 4. View logs
docker-compose logs -f backend

# Access at http://localhost (port 80 via Nginx)
```

---

## Option 3: AWS EKS Production Deployment

### Step 1: Create EKS Cluster

```bash
eksctl create cluster \
  --name proposalforge-prod \
  --region ap-south-1 \
  --nodegroup-name standard-workers \
  --node-type t3.large \
  --nodes 3 \
  --nodes-min 2 \
  --nodes-max 10 \
  --managed
```

### Step 2: Build and Push Docker Images to ECR

```bash
# Authenticate Docker to ECR
aws ecr get-login-password --region ap-south-1 | \
  docker login --username AWS --password-stdin \
  <account-id>.dkr.ecr.ap-south-1.amazonaws.com

# Build and push backend
docker build -f docker/Dockerfile.backend -t proposalforge-backend ./backend
docker tag proposalforge-backend:latest \
  <account-id>.dkr.ecr.ap-south-1.amazonaws.com/proposalforge-backend:latest
docker push <account-id>.dkr.ecr.ap-south-1.amazonaws.com/proposalforge-backend:latest

# Build and push frontend
docker build -f docker/Dockerfile.frontend -t proposalforge-frontend ./frontend
docker tag proposalforge-frontend:latest \
  <account-id>.dkr.ecr.ap-south-1.amazonaws.com/proposalforge-frontend:latest
docker push <account-id>.dkr.ecr.ap-south-1.amazonaws.com/proposalforge-frontend:latest
```

### Step 3: Store Secrets in AWS Secrets Manager

```bash
aws secretsmanager create-secret \
  --name proposalforge/prod \
  --region ap-south-1 \
  --secret-string '{
    "OPENAI_API_KEY": "sk-...",
    "JWT_SECRET": "your-256-bit-secret",
    "JWT_REFRESH_SECRET": "your-refresh-secret",
    "MONGODB_URI": "mongodb+srv://...",
    "REDIS_URL": "redis://...",
    "AWS_ACCESS_KEY_ID": "...",
    "AWS_SECRET_ACCESS_KEY": "..."
  }'
```

### Step 4: Apply Kubernetes Manifests

```bash
# Apply all K8s configs
kubectl apply -f k8s/

# Check deployment status
kubectl get pods -n proposalforge
kubectl get services -n proposalforge

# Get Load Balancer URL
kubectl get ingress -n proposalforge
```

### Step 5: Configure MongoDB Atlas

1. Create M30 cluster in ap-south-1 region
2. Set up VPC peering with your EKS VPC
3. Whitelist EKS node IPs
4. Create database user with readWrite on `proposalforge` db
5. Run seed: `kubectl exec -it <backend-pod> -- node dist/scripts/seed.js`

---

## Kubernetes Manifests (k8s/)

### backend-deployment.yaml
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: pf-backend
  namespace: proposalforge
spec:
  replicas: 3
  selector:
    matchLabels:
      app: pf-backend
  template:
    metadata:
      labels:
        app: pf-backend
    spec:
      containers:
      - name: backend
        image: <ecr-url>/proposalforge-backend:latest
        ports:
        - containerPort: 4000
        envFrom:
        - secretRef:
            name: pf-secrets
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 4000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 4000
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: pf-backend-svc
  namespace: proposalforge
spec:
  selector:
    app: pf-backend
  ports:
  - port: 4000
    targetPort: 4000
  type: ClusterIP
```

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | ✅ | OpenAI API key (sk-...) |
| `MONGODB_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | 256-bit JWT signing secret |
| `JWT_REFRESH_SECRET` | ✅ | Refresh token secret |
| `REDIS_URL` | ✅ | Redis connection URL |
| `AWS_REGION` | ⬜ | AWS region (default: ap-south-1) |
| `AWS_ACCESS_KEY_ID` | ⬜ | AWS access key (for S3/SES) |
| `AWS_SECRET_ACCESS_KEY` | ⬜ | AWS secret key |
| `S3_BUCKET_NAME` | ⬜ | S3 bucket for document storage |
| `OPENAI_MODEL` | ⬜ | Model name (default: gpt-4o) |
| `OPENAI_MAX_TOKENS` | ⬜ | Max tokens per request (default: 4096) |
| `PORT` | ⬜ | Backend port (default: 4000) |
| `FRONTEND_URL` | ⬜ | Frontend URL for CORS |
| `NODE_ENV` | ⬜ | production / development |

---

## Monitoring & Observability

### CloudWatch Dashboards
- API latency P50/P95/P99
- Agent pipeline success rate
- Token usage per agent
- Error rates by endpoint

### Alerts
```bash
# Create CPU alarm
aws cloudwatch put-metric-alarm \
  --alarm-name pf-backend-cpu-high \
  --metric-name CPUUtilization \
  --namespace AWS/EKS \
  --statistic Average \
  --period 300 \
  --threshold 80 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 2 \
  --alarm-actions arn:aws:sns:ap-south-1:<id>:pf-alerts
```

---

## CI/CD Pipeline (GitHub Actions)

```yaml
# .github/workflows/deploy.yml
name: Deploy to AWS EKS

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ap-south-1
      - name: Build and push backend
        run: |
          docker build -f docker/Dockerfile.backend -t pf-backend ./backend
          docker tag pf-backend ${{ secrets.ECR_REGISTRY }}/pf-backend:${{ github.sha }}
          docker push ${{ secrets.ECR_REGISTRY }}/pf-backend:${{ github.sha }}
      - name: Deploy to EKS
        run: |
          aws eks update-kubeconfig --name proposalforge-prod --region ap-south-1
          kubectl set image deployment/pf-backend backend=${{ secrets.ECR_REGISTRY }}/pf-backend:${{ github.sha }}
          kubectl rollout status deployment/pf-backend
```

---

## Scaling Recommendations

| Load | Backend Pods | Redis | MongoDB |
|------|-------------|-------|---------|
| <100 users | 2 | r7g.small | M10 |
| 100-500 users | 3-5 | r7g.medium | M20 |
| 500-2000 users | 5-10 | r7g.large | M30 |
| 2000+ users | 10+ + HPA | r7g.xlarge cluster | M50+ sharded |
