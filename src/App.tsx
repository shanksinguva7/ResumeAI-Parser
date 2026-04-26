import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  History, 
  User, 
  Mail, 
  Phone, 
  Briefcase, 
  GraduationCap, 
  Code,
  ArrowLeft,
  Trash2,
  ExternalLink
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { extractTextFromFile, parseResumeWithAI } from './services/parser';
import { ResumeData, ParsedResume } from './types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [view, setView] = useState<'upload' | 'results' | 'history'>('upload');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const [currentResumes, setCurrentResumes] = useState<ResumeData[]>([]);
  const [selectedResume, setSelectedResume] = useState<ResumeData | null>(null);
  const [history, setHistory] = useState<ResumeData[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [targetJob, setTargetJob] = useState('');

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/resumes');
      const data = await res.json();
      setHistory(data);
    } catch (err) {
      console.error('Failed to fetch history', err);
    }
  };

  const handleFilesUpload = async (files: FileList | File[]) => {
    setIsProcessing(true);
    setError(null);
    setProcessingProgress({ current: 0, total: files.length });
    const processedResumes: ResumeData[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProcessingProgress({ current: i + 1, total: files.length });
        
        try {
          const text = await extractTextFromFile(file);
          const parsed = await parseResumeWithAI(text, targetJob);
          
          const payload: ResumeData = {
            name: parsed.name,
            email: parsed.email,
            phone: parsed.phone,
            skills: parsed.skills.join(', '),
            education: parsed.education.join('\n'),
            experience: parsed.experience.join('\n'),
            projects: parsed.projects.join('\n'),
            target_job: targetJob,
            suitability_score: parsed.suitability_score,
            suitability_reason: parsed.suitability_reason,
            raw_text: text
          };

          const saveRes = await fetch('/api/resumes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          
          const { id } = await saveRes.json();
          processedResumes.push({ ...payload, id });
        } catch (err: any) {
          console.error(`Failed to process ${file.name}`, err);
          // Continue with next file
        }
      }
      
      if (processedResumes.length > 0) {
        setCurrentResumes(processedResumes);
        setSelectedResume(null);
        setView('results');
        fetchHistory();
      } else {
        setError('Failed to process any of the uploaded files.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred while processing the resumes.');
    } finally {
      setIsProcessing(false);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const onDragLeave = () => setDragActive(false);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesUpload(e.dataTransfer.files);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFilesUpload(e.target.files);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 bg-emerald-50 border-emerald-100';
    if (score >= 50) return 'text-amber-600 bg-amber-50 border-amber-100';
    return 'text-rose-600 bg-rose-50 border-rose-100';
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col">
      {/* Header */}
      <header className="glass sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('upload')}>
          <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center">
            <FileText className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">ResumeAI <span className="text-zinc-400 font-normal">Parser</span></h1>
        </div>
        <nav className="flex items-center gap-4">
          <button 
            onClick={() => setView('history')}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2",
              view === 'history' ? "bg-zinc-900 text-white" : "hover:bg-zinc-200 text-zinc-600"
            )}
          >
            <History size={18} />
            History
          </button>
        </nav>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full p-6">
        <AnimatePresence mode="wait">
          {view === 'upload' && (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full flex flex-col items-center justify-center py-10"
            >
              <div className="text-center mb-8">
                <h2 className="text-4xl font-bold mb-4">Upload resumes</h2>
                <p className="text-zinc-500 max-w-md mx-auto">
                  Upload multiple resumes to compare candidates and see their AI-powered suitability scores.
                </p>
              </div>

              <div className="w-full max-w-2xl mb-6">
                <label className="block text-sm font-semibold text-zinc-700 mb-2">
                  Target Job Position & Requirements
                </label>
                <textarea 
                  value={targetJob}
                  onChange={(e) => setTargetJob(e.target.value)}
                  placeholder="e.g. Senior Frontend Engineer with 5+ years of React experience and knowledge of Tailwind CSS."
                  className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 outline-none transition-all min-h-[100px] resize-none"
                />
              </div>

              <div 
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                className={cn(
                  "w-full max-w-2xl aspect-[16/9] rounded-3xl border-2 border-dashed transition-all flex flex-col items-center justify-center gap-6 cursor-pointer relative overflow-hidden",
                  dragActive ? "border-zinc-900 bg-zinc-100 scale-[1.02]" : "border-zinc-200 bg-white hover:border-zinc-400",
                  isProcessing && "pointer-events-none opacity-50"
                )}
              >
                <input 
                  type="file" 
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                  onChange={onFileChange}
                  accept=".pdf,.docx"
                  multiple
                />
                
                {isProcessing ? (
                  <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-12 h-12 text-zinc-900 animate-spin" />
                    <p className="font-medium animate-pulse">
                      Processing {processingProgress.current} of {processingProgress.total} documents...
                    </p>
                    <div className="w-64 h-2 bg-zinc-100 rounded-full overflow-hidden">
                      <motion.div 
                        className="h-full bg-zinc-900"
                        initial={{ width: 0 }}
                        animate={{ width: `${(processingProgress.current / processingProgress.total) * 100}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="w-20 h-20 bg-zinc-100 rounded-full flex items-center justify-center">
                      <Upload className="w-10 h-10 text-zinc-400" />
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-semibold">Drop files or folders here</p>
                      <p className="text-sm text-zinc-400">PDF or DOCX (Multiple files supported)</p>
                    </div>
                  </>
                )}
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-6 flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-full text-sm font-medium"
                >
                  <AlertCircle size={16} />
                  {error}
                </motion.div>
              )}
            </motion.div>
          )}

          {view === 'results' && currentResumes.length > 0 && (
            <motion.div 
              key="results"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              {!selectedResume ? (
                <>
                  <div className="flex items-center justify-between">
                    <button 
                      onClick={() => setView('upload')}
                      className="flex items-center gap-2 text-zinc-500 hover:text-zinc-900 transition-colors"
                    >
                      <ArrowLeft size={20} />
                      Back to upload
                    </button>
                    <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 px-4 py-2 rounded-full text-sm font-bold">
                      <CheckCircle2 size={18} />
                      Batch Processing Complete
                    </div>
                  </div>

                  {targetJob && (
                    <div className="bg-zinc-900 text-white p-6 rounded-3xl flex items-center justify-between">
                      <div>
                        <h4 className="text-zinc-400 uppercase tracking-widest text-[10px] font-bold mb-1">Target Position & Requirements</h4>
                        <p className="text-lg font-medium leading-relaxed">{targetJob}</p>
                      </div>
                      <Briefcase className="text-zinc-700 shrink-0 ml-6" size={32} />
                    </div>
                  )}

                  <div className="space-y-4">
                    <h3 className="text-xl font-bold">Candidate Comparison</h3>
                    <div className="grid grid-cols-1 gap-4">
                      {currentResumes.sort((a, b) => (b.suitability_score || 0) - (a.suitability_score || 0)).map((resume, idx) => (
                        <motion.div 
                          key={resume.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          onClick={() => setSelectedResume(resume)}
                          className="bg-white p-6 rounded-3xl border border-zinc-100 shadow-sm hover:border-zinc-300 transition-all cursor-pointer group"
                        >
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="flex items-center gap-4">
                              <div className="w-14 h-14 bg-zinc-100 rounded-2xl flex items-center justify-center text-zinc-900 group-hover:bg-zinc-900 group-hover:text-white transition-colors">
                                <User size={28} />
                              </div>
                              <div>
                                <h4 className="text-xl font-bold">{resume.name}</h4>
                                <div className="flex items-center gap-3 text-sm text-zinc-400 mt-1">
                                  <span className="flex items-center gap-1"><Mail size={14} /> {resume.email}</span>
                                  <span className="flex items-center gap-1"><Phone size={14} /> {resume.phone}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-col items-end gap-2">
                              <div className={cn(
                                "px-4 py-2 rounded-2xl border text-center min-w-[120px]",
                                getScoreColor(resume.suitability_score || 0)
                              )}>
                                <div className="text-2xl font-black">{resume.suitability_score}%</div>
                                <div className="text-[10px] uppercase font-bold tracking-wider opacity-70">Suitability</div>
                              </div>
                            </div>
                          </div>

                          <div className="mt-6 pt-6 border-t border-zinc-50 grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div>
                              <h5 className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 mb-3">AI Analysis</h5>
                              <p className="text-sm text-zinc-600 italic leading-relaxed">
                                "{resume.suitability_reason}"
                              </p>
                            </div>
                            <div>
                              <h5 className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 mb-3">Key Skills</h5>
                              <div className="flex flex-wrap gap-1.5">
                                {resume.skills.split(',').slice(0, 8).map((skill, i) => (
                                  <span key={i} className="px-2 py-1 bg-zinc-50 text-zinc-500 rounded-lg text-[10px] font-medium border border-zinc-100">
                                    {skill.trim()}
                                  </span>
                                ))}
                                {resume.skills.split(',').length > 8 && (
                                  <span className="text-[10px] text-zinc-400 font-medium self-center ml-1">
                                    +{resume.skills.split(',').length - 8} more
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-8">
                  <div className="flex items-center justify-between">
                    <button 
                      onClick={() => setSelectedResume(null)}
                      className="flex items-center gap-2 text-zinc-500 hover:text-zinc-900 transition-colors"
                    >
                      <ArrowLeft size={20} />
                      Back to candidates
                    </button>
                    <div className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold border",
                      getScoreColor(selectedResume.suitability_score || 0)
                    )}>
                      <CheckCircle2 size={18} />
                      {selectedResume.suitability_score}% Suitability
                    </div>
                  </div>

                  {selectedResume.target_job && (
                    <div className="bg-zinc-900 text-white p-6 rounded-3xl flex items-center justify-between">
                      <div>
                        <h4 className="text-zinc-400 uppercase tracking-widest text-[10px] font-bold mb-1">Target Position</h4>
                        <p className="text-xl font-semibold">{selectedResume.target_job}</p>
                      </div>
                      <Briefcase className="text-zinc-700" size={32} />
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="md:col-span-1 space-y-6">
                      <div className="bg-white p-6 rounded-3xl shadow-sm border border-zinc-100">
                        <div className="w-20 h-20 bg-zinc-900 rounded-2xl flex items-center justify-center mb-6">
                          <User className="text-white w-10 h-10" />
                        </div>
                        <h3 className="text-2xl font-bold mb-6">{selectedResume.name}</h3>
                        
                        <div className="space-y-4">
                          <div className="flex items-center gap-3 text-zinc-600">
                            <Mail size={18} />
                            <span className="text-sm">{selectedResume.email}</span>
                          </div>
                          <div className="flex items-center gap-3 text-zinc-600">
                            <Phone size={18} />
                            <span className="text-sm">{selectedResume.phone}</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white p-6 rounded-3xl shadow-sm border border-zinc-100">
                        <div className="flex items-center gap-2 mb-4">
                          <Code className="text-zinc-400" size={20} />
                          <h4 className="font-bold uppercase tracking-wider text-xs text-zinc-400">Skills</h4>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {selectedResume.skills.split(',').map((skill, i) => (
                            <span key={i} className="px-3 py-1 bg-zinc-100 text-zinc-700 rounded-full text-xs font-medium">
                              {skill.trim()}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="bg-white p-6 rounded-3xl shadow-sm border border-zinc-100">
                        <div className="flex items-center gap-2 mb-4">
                          <AlertCircle className="text-zinc-400" size={20} />
                          <h4 className="font-bold uppercase tracking-wider text-xs text-zinc-400">AI Suitability Reason</h4>
                        </div>
                        <p className="text-sm text-zinc-600 italic leading-relaxed">
                          {selectedResume.suitability_reason}
                        </p>
                      </div>
                    </div>

                    <div className="md:col-span-2 space-y-8">
                      <section className="bg-white p-8 rounded-3xl shadow-sm border border-zinc-100">
                        <div className="flex items-center gap-2 mb-6">
                          <Briefcase className="text-zinc-400" size={20} />
                          <h4 className="font-bold uppercase tracking-wider text-xs text-zinc-400">Professional Experience</h4>
                        </div>
                        <div className="space-y-6">
                          {selectedResume.experience.split('\n').filter(e => e.trim()).map((exp, i) => (
                            <div key={i} className="relative pl-6 border-l border-zinc-100">
                              <div className="absolute left-[-5px] top-2 w-2 h-2 rounded-full bg-zinc-900" />
                              <p className="text-sm leading-relaxed text-zinc-700">{exp}</p>
                            </div>
                          ))}
                        </div>
                      </section>

                      {selectedResume.projects && selectedResume.projects.trim() && (
                        <section className="bg-white p-8 rounded-3xl shadow-sm border border-zinc-100">
                          <div className="flex items-center gap-2 mb-6">
                            <FileText className="text-zinc-400" size={20} />
                            <h4 className="font-bold uppercase tracking-wider text-xs text-zinc-400">Projects</h4>
                          </div>
                          <div className="space-y-6">
                            {selectedResume.projects.split('\n').filter(p => p.trim()).map((proj, i) => (
                              <div key={i} className="relative pl-6 border-l border-zinc-100">
                                <div className="absolute left-[-5px] top-2 w-2 h-2 rounded-full bg-indigo-500" />
                                <p className="text-sm leading-relaxed text-zinc-700">{proj}</p>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      <section className="bg-white p-8 rounded-3xl shadow-sm border border-zinc-100">
                        <div className="flex items-center gap-2 mb-6">
                          <GraduationCap className="text-zinc-400" size={20} />
                          <h4 className="font-bold uppercase tracking-wider text-xs text-zinc-400">Education</h4>
                        </div>
                        <div className="space-y-4">
                          {selectedResume.education.split('\n').map((edu, i) => (
                            <div key={i} className="flex items-start gap-3">
                              <div className="mt-1 w-1.5 h-1.5 rounded-full bg-zinc-300 shrink-0" />
                              <p className="text-sm text-zinc-700">{edu}</p>
                            </div>
                          ))}
                        </div>
                      </section>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {view === 'history' && (
            <motion.div 
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold">Parsing History</h2>
                <button 
                  onClick={() => setView('upload')}
                  className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors"
                >
                  Parse New Resumes
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {history.length === 0 ? (
                  <div className="text-center py-20 bg-white rounded-3xl border border-zinc-100">
                    <p className="text-zinc-400">No resumes parsed yet.</p>
                  </div>
                ) : (
                  history.map((resume) => (
                    <div 
                      key={resume.id}
                      className="group bg-white p-6 rounded-2xl border border-zinc-100 hover:border-zinc-300 transition-all flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center text-zinc-400 group-hover:bg-zinc-900 group-hover:text-white transition-colors">
                          <FileText size={24} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-lg">{resume.name}</h4>
                            {resume.target_job && (
                              <span className="px-2 py-0.5 bg-zinc-100 text-zinc-500 rounded text-[10px] font-bold uppercase tracking-wider max-w-[150px] truncate">
                                {resume.target_job}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-zinc-400">{resume.email} • {new Date(resume.created_at!).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "px-3 py-1 rounded-lg border text-xs font-bold",
                          getScoreColor(resume.suitability_score || 0)
                        )}>
                          {resume.suitability_score}%
                        </div>
                        <button 
                          onClick={() => {
                            setCurrentResumes([resume]);
                            setSelectedResume(resume);
                            setView('results');
                          }}
                          className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-400 hover:text-zinc-900 transition-colors"
                        >
                          <ExternalLink size={20} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="p-6 text-center text-zinc-400 text-xs border-t border-zinc-100">
        &copy; {new Date().getFullYear()} ResumeAI Parser. Powered by Gemini Flash.
      </footer>
    </div>
  );
}
