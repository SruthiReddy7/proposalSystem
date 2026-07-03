// UploadPage.tsx
import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import api from '@/lib/api';
import { Upload, FileText, Loader2, CheckCircle2, Bot } from 'lucide-react';

export default function UploadPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);

  const onDrop = useCallback((files: File[]) => { if (files[0]) setFile(files[0]); }, []);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'application/pdf': ['.pdf'], 'text/plain': ['.txt'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    maxFiles: 1,
  });

  const submit = async () => {
    if (!projectId) return;
    setIsUploading(true);
    try {
      if (file) {
        const form = new FormData();
        form.append('document', file);
        await api.post(`/documents/${projectId}/upload`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
      } else if (text.trim().length > 50) {
        await api.post(`/documents/${projectId}/text`, { text });
      } else { alert('Add a file or paste requirements text (min 50 chars)'); setIsUploading(false); return; }
      setUploaded(true);
    } finally { setIsUploading(false); }
  };

  return (
    <div className="p-6 max-w-xl">
      <h1 className="text-xl font-bold mb-1">Upload Requirements</h1>
      <p className="text-sm text-muted-foreground mb-6">PDF, DOCX, or TXT · Max 50MB</p>

      <div className="section-card space-y-5">
        <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all
          ${isDragActive ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/20' : 'border-border hover:border-indigo-400'}`}>
          <input {...getInputProps()} />
          <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-medium">{file ? file.name : 'Drop file here or click to browse'}</p>
          <p className="text-xs text-muted-foreground mt-1">{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB · ${file.type}` : 'Supports PDF, DOCX, TXT'}</p>
          {file && <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto mt-2" />}
        </div>

        <div className="text-center text-xs text-muted-foreground">— or paste text —</div>

        <textarea
          className="w-full border border-border rounded-lg px-3 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          rows={6} placeholder="Paste your RFP, RFI, or business requirements here…"
          value={text} onChange={(e) => setText(e.target.value)}
        />

        {uploaded ? (
          <button onClick={() => navigate(`/projects/${projectId}/agents`)}
            className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 rounded-lg text-sm">
            <Bot className="w-4 h-4" /> Run AI Agents
          </button>
        ) : (
          <button onClick={submit} disabled={isUploading || (!file && text.trim().length < 50)}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg text-sm">
            {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            {isUploading ? 'Uploading…' : 'Analyze with AI Agents'}
          </button>
        )}
      </div>
    </div>
  );
}
