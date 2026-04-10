"use client";

import { useEffect, useRef, useState, use } from "react";
import { useRouter } from "next/navigation";
import { getVideoUrl } from "@/lib/store";

const API = "http://localhost:8000";

// ── Agents definition ─────────────────────────────────────────────────────────

type AgentId = "cuts" | "music" | "color";

type Cut = { timestamp: string; action: string; reason: string };
type ApiResult = {
  mood: string;
  pace: string;
  music_suggestion: string;
  cuts: Cut[];
  step_log: string[];
};

interface Agent {
  id: AgentId;
  name: string;
  description: string;
  defaultCommand: string;
  accent: string; // tailwind color token
}

const AGENTS: Agent[] = [
  {
    id: "cuts",
    name: "Cuts",
    description: "Finds the best cut points",
    defaultCommand: "Analyze the transcript and suggest precise cut points to improve pacing",
    accent: "violet",
  },
  {
    id: "music",
    name: "Music",
    description: "Suggests soundtrack & mood",
    defaultCommand: "Analyze the mood and suggest music style and tempo",
    accent: "sky",
  },
  {
    id: "color",
    name: "Color",
    description: "Recommends color grading",
    defaultCommand: "Analyze the content and suggest a color grading style that fits the mood",
    accent: "amber",
  },
];

// ── Main page ─────────────────────────────────────────────────────────────────

export default function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");

  useEffect(() => {
    setVideoSrc(getVideoUrl());
    const t = localStorage.getItem(`transcript_${id}`);
    if (t) setTranscript(t);
  }, [id]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Top bar */}
      <header className="h-12 border-b border-zinc-900 flex items-center px-5 gap-4 shrink-0">
        <button
          onClick={() => router.push("/")}
          className="text-zinc-600 hover:text-zinc-300 transition-colors text-sm"
        >
          ← Back
        </button>
        <span className="text-zinc-600 text-xs">|</span>
        <span className="text-zinc-400 text-sm font-medium">Project #{id}</span>
        <div className="ml-auto flex items-center gap-1.5 text-violet-500">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-500 inline-block animate-pulse" />
          <span className="text-xs font-medium">Agents ready</span>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left — video player */}
        <div className="w-[55%] flex flex-col border-r border-zinc-900 bg-black">
          <div className="flex-1 flex items-center justify-center">
            {videoSrc ? (
              <video
                ref={videoRef}
                src={videoSrc}
                controls
                className="max-h-full max-w-full"
              />
            ) : (
              <div className="text-zinc-700 text-sm">No video source available</div>
            )}
          </div>
          {/* Transcript preview */}
          <div className="border-t border-zinc-900 p-4 h-36 overflow-y-auto">
            <p className="text-xs text-zinc-600 uppercase tracking-widest mb-2">Transcript</p>
            <p className="text-zinc-400 text-sm leading-relaxed whitespace-pre-wrap">
              {transcript || "No transcript loaded."}
            </p>
          </div>
        </div>

        {/* Right — agents */}
        <div className="w-[45%] flex flex-col gap-0 overflow-y-auto divide-y divide-zinc-900">
          {AGENTS.map((agent) => (
            <AgentPanel
              key={agent.id}
              agent={agent}
              projectId={Number(id)}
              transcript={transcript}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Agent panel ───────────────────────────────────────────────────────────────

type AgentState = "idle" | "running" | "done" | "error";

function AgentPanel({
  agent,
  projectId,
  transcript,
}: {
  agent: Agent;
  projectId: number;
  transcript: string;
}) {
  const [command, setCommand] = useState(agent.defaultCommand);
  const [state, setState] = useState<AgentState>("idle");
  const [result, setResult] = useState<ApiResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  async function run() {
    setState("running");
    setResult(null);
    setErrorMsg("");
    try {
      const res = await fetch(`${API}/analyze/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project_id: projectId, transcript, command }),
      });
      if (!res.ok) throw new Error(await res.text());
      setResult(await res.json());
      setState("done");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
      setState("error");
    }
  }

  const accent = accentClasses[agent.accent] ?? accentClasses.violet;

  return (
    <div className="p-5 space-y-3">
      {/* Agent header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded ${accent.badge}`}>
            {agent.name}
          </span>
          <span className="text-zinc-500 text-xs">{agent.description}</span>
        </div>
        {state === "running" && (
          <span className={`w-3 h-3 rounded-full border-2 ${accent.spinner} border-t-transparent animate-spin block`} />
        )}
      </div>

      {/* Command input */}
      <div className="flex gap-2">
        <input
          className="flex-1 rounded-md bg-zinc-900 border border-zinc-800 px-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-violet-600"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") run(); }}
          placeholder="Describe what you want…"
        />
        <button
          onClick={run}
          disabled={state === "running" || !transcript}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold disabled:opacity-30 disabled:cursor-not-allowed transition-colors ${accent.btn}`}
        >
          Run
        </button>
      </div>

      {/* Results */}
      {state === "done" && result && (
        <AgentResult agentId={agent.id} result={result} accent={accent} />
      )}
      {state === "error" && (
        <p className="text-red-400 text-xs">{errorMsg}</p>
      )}
    </div>
  );
}

// ── Result renderers ──────────────────────────────────────────────────────────

function AgentResult({
  agentId,
  result,
  accent,
}: {
  agentId: AgentId;
  result: ApiResult;
  accent: AccentSet;
}) {
  if (agentId === "cuts") {
    return (
      <div className="space-y-1.5">
        {result.cuts.map((cut, i) => (
          <div key={i} className="flex items-start gap-2 bg-zinc-900 rounded-md px-3 py-2">
            <span className="font-mono text-violet-400 text-xs w-11 shrink-0">{cut.timestamp}</span>
            <span
              className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                cut.action === "cut"
                  ? "bg-red-900/60 text-red-300"
                  : cut.action === "highlight"
                  ? "bg-yellow-900/60 text-yellow-300"
                  : "bg-green-900/60 text-green-300"
              }`}
            >
              {cut.action}
            </span>
            <span className="text-zinc-400 text-xs leading-relaxed">{cut.reason}</span>
          </div>
        ))}
        {result.step_log.length > 0 && (
          <p className="text-zinc-600 text-xs pt-1">{result.step_log[0]}</p>
        )}
      </div>
    );
  }

  if (agentId === "music") {
    return (
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <InfoCard label="Mood" value={result.mood} />
          <InfoCard label="Pace" value={result.pace} />
        </div>
        <InfoCard label="Music" value={result.music_suggestion} />
        {result.step_log.length > 0 && (
          <p className="text-zinc-600 text-xs">{result.step_log[0]}</p>
        )}
      </div>
    );
  }

  // color agent
  return (
    <div className="space-y-2">
      <InfoCard label="Overall mood" value={result.mood} />
      <div className="bg-zinc-900 rounded-md px-3 py-2 space-y-1">
        <p className="text-[10px] text-zinc-600 uppercase tracking-widest">Grading notes</p>
        {result.step_log.map((s, i) => (
          <p key={i} className="text-zinc-400 text-xs">{s}</p>
        ))}
      </div>
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-zinc-900 rounded-md px-3 py-2">
      <p className="text-[10px] text-zinc-600 uppercase tracking-widest mb-0.5">{label}</p>
      <p className="text-zinc-200 text-xs font-medium">{value}</p>
    </div>
  );
}

// ── Accent helpers ────────────────────────────────────────────────────────────

interface AccentSet {
  badge: string;
  btn: string;
  spinner: string;
}

const accentClasses: Record<string, AccentSet> = {
  violet: {
    badge: "bg-violet-900/60 text-violet-300",
    btn: "bg-violet-700 hover:bg-violet-600 text-white",
    spinner: "border-violet-500",
  },
  sky: {
    badge: "bg-sky-900/60 text-sky-300",
    btn: "bg-sky-700 hover:bg-sky-600 text-white",
    spinner: "border-sky-500",
  },
  amber: {
    badge: "bg-amber-900/60 text-amber-300",
    btn: "bg-amber-700 hover:bg-amber-600 text-white",
    spinner: "border-amber-500",
  },
};
