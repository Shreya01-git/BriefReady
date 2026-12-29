export type ProjectCategory = 'Website' | 'Mobile App' | 'Software' | 'Other';
export type RequirementStatus = 'confirmed' | 'unclear' | 'missing';
export type RequirementCategory =
  | 'objective'
  | 'deliverable'
  | 'feature'
  | 'functional'
  | 'technical'
  | 'deadline'
  | 'budget'
  | 'constraint'
  | 'responsibility';
export type PriorityLevel = 'High' | 'Medium' | 'Low';
export type DeliverableStatus = 'confirmed' | 'awaiting_confirmation';

export interface RequirementItem {
  id: string;
  category: RequirementCategory;
  title: string;
  description: string;
  status: RequirementStatus;
  evidence_quote: string | null;
}

export interface VagueTermItem {
  term: string;
  context_quote: string;
  clarification_reason: string;
}

export interface ScopeGapItem {
  title: string;
  description: string;
  impact: string;
  priority: PriorityLevel;
}

export interface RiskItem {
  title: string;
  description: string;
  category: string;
  priority: PriorityLevel;
}

export interface ClientQuestionItem {
  id: string;
  question: string;
  priority: PriorityLevel;
  related_to: string;
  rationale: string;
}

export interface ProjectBrief {
  project_overview: string;
  objectives: string;
  confirmed_deliverables: string;
  functional_requirements: string;
  technical_requirements: string;
  constraints: string;
  timeline: string;
  responsibilities: string;
  items_to_be_confirmed: string;
}

export interface DeliverableItem {
  id: string;
  title: string;
  status: DeliverableStatus;
  completed: boolean;
  evidence_quote?: string | null;
}

export interface CompletenessScore {
  score: number;
  rating_label: string;
  missing_info_summary: string[];
  explanation: string;
  disclaimer: string;
}

export interface GeminiAnalysisOutput {
  project_overview: string;
  requirements: RequirementItem[];
  vague_terms: VagueTermItem[];
  scope_gaps: ScopeGapItem[];
  risks: RiskItem[];
  client_questions: ClientQuestionItem[];
  project_brief: ProjectBrief;
  deliverables: DeliverableItem[];
  completeness_score: CompletenessScore;
}

export interface AnalysisRecord {
  id: string;
  project_name: string;
  category: ProjectCategory;
  client_request: string;
  created_at: string;
  updated_at: string;
  analysis: GeminiAnalysisOutput;
}

export interface AnalysisSummary {
  id: string;
  project_name: string;
  category: ProjectCategory;
  created_at: string;
  updated_at: string;
  completeness_score: number;
  rating_label: string;
  confirmed_count: number;
  unclear_count: number;
  missing_count: number;
}

export interface AnalysisListResponse {
  total_count: number;
  items: AnalysisSummary[];
}

export interface AnalyzeRequestPayload {
  project_name: string;
  category: ProjectCategory;
  client_request: string;
}

export interface UpdateAnalysisPayload {
  project_brief?: ProjectBrief;
  deliverables?: DeliverableItem[];
}
