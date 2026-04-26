import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';
import { GoogleGenAI, Type } from "@google/genai";
import { ParsedResume } from '../types';

// Use Vite's built-in worker loading for pdfjs-dist
// This is more reliable than external CDNs in the preview environment
import pdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export async function extractTextFromFile(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  
  if (file.type === 'application/pdf') {
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let text = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((item: any) => item.str).join(' ') + '\n';
    }
    return text;
  } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  } else {
    throw new Error('Unsupported file type. Please upload a PDF or DOCX file.');
  }
}

export async function parseResumeWithAI(text: string, targetJob?: string): Promise<ParsedResume> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Extract structured information from the following resume text. 
    
    CRITICAL INSTRUCTIONS:
    1. Distinguish between "Professional Experience" (work history at companies) and "Projects" (personal or academic projects). 
    2. DO NOT include projects in the experience section.
    3. For projects, include the project name and a brief description.
    
    ${targetJob ? `The candidate is applying for the position of: "${targetJob}". 
    Evaluate their suitability for this role. 
    Provide a suitability_score (0-100) and a suitability_reason (1-2 sentences explaining the score).` : 'Provide a suitability_score of 0 and an empty suitability_reason if no target job is provided.'}
    
    If a field is not found, return an empty string or empty array as appropriate.
    
    Resume Text:
    ${text}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Full name of the candidate" },
          email: { type: Type.STRING, description: "Email address" },
          phone: { type: Type.STRING, description: "Phone number" },
          skills: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "List of technical and soft skills"
          },
          education: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "List of educational qualifications (degree, institution, year)"
          },
          experience: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "List of work experiences (title, company, duration, key responsibilities). ONLY include professional work history."
          },
          projects: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "List of personal, academic, or open-source projects (name, description, technologies used)."
          },
          relevance_summary: {
            type: Type.STRING,
            description: "Brief explanation of how the candidate fits the target job (if provided)"
          },
          suitability_score: {
            type: Type.NUMBER,
            description: "A score from 0 to 100 indicating how well the candidate matches the target job"
          },
          suitability_reason: {
            type: Type.STRING,
            description: "A brief explanation for the suitability score"
          }
        },
        required: ["name", "email", "phone", "skills", "education", "experience", "projects", "suitability_score", "suitability_reason"]
      }
    }
  });

  const result = JSON.parse(response.text || '{}');
  return result as ParsedResume;
}
