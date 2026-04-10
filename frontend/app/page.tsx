"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { setVideoUrl } from "@/lib/store";

const API = "http://localhost:8000";

export default function Home() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [transcript, setTranscript] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState("");

  function pickFile(f: File) {
    setFile(f);
    setError("");
  }

  async function handleStart() {
    if (!file || !transcript.trim()) return;
    setTranscribing(true);

    setVideoUrl(URL.createObjectURL(file));

    try {
      const res = await fetch(`${API}/projects/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: file.name.replace(/\.[^.]+$/, ""),
          transcript,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const project = await res.json();
      localStorage.setItem(`transcript_${project.id}`, transcript);
      await new Promise((r) => setTimeout(r, 2200));
      router.push(`/editor/${project.id}`);
    } catch (err: unknown) {
      setTranscribing(false);
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  if (transcribing) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="flex items-center gap-3 text-zinc-300">
          <span className="w-4 h-4 rounded-full border-2 border-violet-500 border-t-transparent animate-spin block" />
          <span className="text-base font-medium tracking-widest">Transcribing</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-8">
      <div className="w-full max-w-md space-y-5">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white tracking-tight">Vibe Editor</h1>
          <p className="text-zinc-500 mt-1.5 text-sm">Drop your video. Let the agents work.</p>
        </div>

        {/* Drop zone */}
        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files[0];
            if (f) pickFile(f);
          }}
          className={`relative rounded-xl border-2 border-dashed p-14 text-center cursor-pointer transition-all ${
            file
              ? "border-violet-600 bg-violet-950/20"
              : dragOver
              ? "border-violet-500 bg-violet-950/10 scale-[1.01]"
              : "border-zinc-800 hover:border-zinc-600"
          }`}
        >
          <input
            ref={fileRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => { if (e.target.files?.[0]) pickFile(e.target.files[0]); }}
          />
          {file ? (
            <div className="space-y-1">
              <VideoIcon className="mx-auto text-violet-400" />
              <p className="text-violet-300 font-medium text-sm mt-2">{file.name}</p>
              <p className="text-zinc-600 text-xs">{(file.size / 1e6).toFixed(1)} MB</p>
            </div>
          ) : (
            <div className="space-y-2">
              <VideoIcon className="mx-auto text-zinc-700" />
              <p className="text-zinc-500 text-sm mt-2">Drop your video here</p>
              <p className="text-zinc-700 text-xs">or click to browse</p>
            </div>
          )}
        </div>

        {/* Transcript */}
        <textarea
          className="w-full h-28 rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-violet-600 resize-none"
          placeholder="Paste your transcript…"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
        />

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          onClick={handleStart}
          disabled={!file || !transcript.trim()}
          className="w-full py-3 rounded-lg bg-violet-600 hover:bg-violet-500 active:bg-violet-700 disabled:opacity-25 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors"
        >
          Start
        </button>
      </div>
    </div>
  );
}

function VideoIcon({ className }: { className?: string }) {
  return (
    <svg
      className={`w-10 h-10 ${className}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.2}
    >
      <rect x="2" y="5" width="14" height="14" rx="2" />
      <path d="M16 10l6-4v12l-6-4V10z" />
    </svg>
  );
}
