export interface Resume {
  id: string;
  user_id: string;
  file_name: string;
  storage_path: string;
  extracted_text: string | null;
  status: "pending" | "processing" | "done" | "error";
  created_at: string;
}

export interface ResumeAnalysis {
  resume_id: string;
  ats_score: number;
}
