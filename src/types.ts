export interface ResumeData {
  id?: number;
  name: string;
  email: string;
  phone: string;
  skills: string;
  education: string;
  experience: string;
  projects: string;
  target_job?: string;
  suitability_score?: number;
  suitability_reason?: string;
  raw_text?: string;
  created_at?: string;
}

export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  skills: string[];
  education: string[];
  experience: string[];
  projects: string[];
  relevance_summary?: string;
  suitability_score: number;
  suitability_reason: string;
}
