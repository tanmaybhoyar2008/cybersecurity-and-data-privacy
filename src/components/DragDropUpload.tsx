import React, { useRef, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Shield,
  UploadCloud,
} from 'lucide-react';

interface DragDropUploadProps {
  maxFileSizeMB: number;
  onFileSelected: (file: File) => void | Promise<unknown>;
  isScanning: boolean;
}

export const DragDropUpload: React.FC<DragDropUploadProps> = ({
  maxFileSizeMB,
  onFileSelected,
  isScanning,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`relative overflow-hidden rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition duration-200 ${
        isDragging
          ? 'border-cyan-400 bg-gradient-to-br from-cyan-950/90 via-blue-950/85 to-indigo-950/90 scale-[1.01] shadow-lg shadow-cyan-950/50'
          : 'border-cyan-400/40 bg-gradient-to-br from-[#07132b]/85 via-[#0d1c42]/80 to-[#17143d]/85 hover:border-cyan-300/75'
      }`}
    >
      {isScanning && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-cyan-400/30 to-transparent pg-scan-beam"
        />
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".txt,.csv,text/plain,text/csv"
        className="sr-only"
        aria-label="Upload TXT or CSV document"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="relative mx-auto w-14 h-14 flex items-center justify-center mb-3">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl bg-cyan-400/25 pg-radar-ring"
        />
        <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 via-blue-600 to-fuchsia-600 text-white flex items-center justify-center shadow-lg">
          <UploadCloud className="w-6 h-6" />
        </div>
      </div>

      <h3 className="text-sm sm:text-base font-bold text-white">
        Drag &amp; drop a TXT or CSV file here
      </h3>
      <p className="text-xs sm:text-sm text-sky-200/80 mt-1 max-w-md mx-auto">
        Processed strictly inside your browser memory (up to {maxFileSizeMB} MB).
        Never uploaded to any server.
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          disabled={isScanning}
          onClick={() => inputRef.current?.click()}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white text-xs sm:text-sm font-bold shadow-md transition cursor-pointer disabled:opacity-60"
        >
          Browse Local File
        </button>

        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/20 text-sky-200 border border-blue-400/35 font-medium">
            <FileText className="w-3.5 h-3.5" />
            .TXT
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/35 font-medium">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            .CSV (Structure-Safe)
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-400/35 font-semibold">
            <Shield className="w-3.5 h-3.5" />
            Zero Upload
          </span>
        </div>
      </div>
    </div>
  );
};
