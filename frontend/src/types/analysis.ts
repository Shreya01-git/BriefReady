export type ProjectCategory = 'Website' | 'Mobile App' | 'Software' | 'Other';
export type RequirementStatus = 'confirmed' | 'unclear' | 'missing';
export type RequirementCategory =
  | 'objective'
  | 'deliverable'
  | 'feature'
  | 'functional'
  | 'non_functional'
  | 'technical'
  | 'deadline'
  | 'budget'
  | 'constraint'
  | 'responsibility'
  | 'security'
  | 'integration'
  | 'hosting'
  | 'authentication'
  | 'payment'
  | 'shipping'
  | 'product_attribute'
  | 'inventory'
  | 'user_role'
  | 'maintenance'
  | 'performance'
  | 'accessibility';
export type PriorityLevel = 'High' | 'Medium' | 'Low';
export type DeliverableStatus = 'confirmed' | 'awaiting_confirmation' | 'suggested';

export interface RequirementItem {
  id: string;
  category: RequirementCategory;
  title: string;
  description: string;
  status: RequirementStatus;
  evidence_quote: string | null;
  status_reason: string;
}

export interface VagueTermItem {
  term: string;
  context_quote: string;
  why_vague: string;
  clarification_needed: string;
  suggested_question: string;
}

export interface ScopeGapItem {
  title: string;
  description: string;
  evidence_or_explanation: string;
  impact: string;
  priority: PriorityLevel;
  recommended_clarification: string;
}

export interface RiskItem {
  title: string;
  category: string;
  description: string;
  likelihood: PriorityLevel;
  impact: PriorityLevel;
  priority: PriorityLevel;
  mitigation_suggestion: string;
}

export interface ClientQuestionItem {
  id: string;
  question: string;
  topic: string;
  priority: PriorityLevel;
  why_it_matters: string;
  related_to: string | null;
}

export interface ProjectBrief {
  project_overview: string;
  business_objectives: string;
  confirmed_requirements: string;
  functional_requirements: string;
  non_functional_requirements: string;
  in_scope_items: string;
  out_of_scope_items: string;
  technical_requirements: string;
  project_constraints: string;
  timeline_and_milestones: string;
  deliverables: string;
  acceptance_criteria: string;
  assumptions: string;
  dependencies: string;
  client_responsibilities: string;
  items_awaiting_confirmation: string;
  risks_and_mitigation: string;
}

export interface DeliverableItem {
  id: string;
  title: string;
  description: string;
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
