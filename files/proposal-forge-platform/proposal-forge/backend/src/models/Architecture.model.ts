import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IArchitecture extends Document {
  _id: Types.ObjectId;
  projectId: Types.ObjectId;
  organizationId: Types.ObjectId;
  version: number;

  solutionOverview: string;
  architecturePattern: string;

  techStack: {
    frontend: { technology: string; version?: string; rationale: string }[];
    backend: { technology: string; version?: string; rationale: string }[];
    database: { technology: string; type: string; rationale: string }[];
    infrastructure: { technology: string; rationale: string }[];
    ai: { technology: string; purpose: string }[];
    security: { technology: string; purpose: string }[];
  };

  microservices: {
    name: string;
    responsibility: string;
    technology: string;
    endpoints: string[];
    dependencies: string[];
  }[];

  dataModels: {
    entity: string;
    fields: { name: string; type: string; required: boolean; description: string }[];
    relationships: string[];
  }[];

  apiDesign: {
    style: string;
    authentication: string;
    versioning: string;
    rateLimit: string;
    endpoints: {
      method: string;
      path: string;
      description: string;
      auth: boolean;
    }[];
  };

  deploymentArchitecture: {
    provider: string;
    regions: string[];
    containerization: string;
    orchestration: string;
    ciCd: string;
    monitoring: string;
    scaling: string;
  };

  securityArchitecture: {
    authStrategy: string;
    encryptionAtRest: string;
    encryptionInTransit: string;
    owasp: string[];
    compliance: string[];
  };

  diagramUrls: {
    systemArchitecture?: string;
    componentDiagram?: string;
    sequenceDiagram?: string;
    erDiagram?: string;
    deploymentDiagram?: string;
  };

  rawOutput: string;
  tokensUsed: number;
  processingTimeMs: number;
  createdAt: Date;
  updatedAt: Date;
}

const ArchitectureSchema = new Schema<IArchitecture>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization' },
    version: { type: Number, default: 1 },
    solutionOverview: String,
    architecturePattern: String,
    techStack: {
      frontend: [{ technology: String, version: String, rationale: String }],
      backend: [{ technology: String, version: String, rationale: String }],
      database: [{ technology: String, type: String, rationale: String }],
      infrastructure: [{ technology: String, rationale: String }],
      ai: [{ technology: String, purpose: String }],
      security: [{ technology: String, purpose: String }],
    },
    microservices: [
      {
        name: String,
        responsibility: String,
        technology: String,
        endpoints: [String],
        dependencies: [String],
        _id: false,
      },
    ],
    dataModels: [
      {
        entity: String,
        fields: [{ name: String, type: String, required: Boolean, description: String, _id: false }],
        relationships: [String],
        _id: false,
      },
    ],
    apiDesign: {
      style: String,
      authentication: String,
      versioning: String,
      rateLimit: String,
      endpoints: [{ method: String, path: String, description: String, auth: Boolean, _id: false }],
    },
    deploymentArchitecture: {
      provider: String,
      regions: [String],
      containerization: String,
      orchestration: String,
      ciCd: String,
      monitoring: String,
      scaling: String,
    },
    securityArchitecture: {
      authStrategy: String,
      encryptionAtRest: String,
      encryptionInTransit: String,
      owasp: [String],
      compliance: [String],
    },
    diagramUrls: {
      systemArchitecture: String,
      componentDiagram: String,
      sequenceDiagram: String,
      erDiagram: String,
      deploymentDiagram: String,
    },
    rawOutput: String,
    tokensUsed: { type: Number, default: 0 },
    processingTimeMs: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Architecture = mongoose.model<IArchitecture>('Architecture', ArchitectureSchema);
