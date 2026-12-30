import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ExternalLink,
  PenTool,
  Plus,
  Sparkles,
  Users,
  Wifi,
} from "lucide-react";
import { useToast } from "../components/ToastProvider";

function LandingPage({ serverReady = false }) {
  const [joinId, setJoinId] = useState("");
  const navigate = useNavigate();
  const toast = useToast();

  const handleCreateRoom = () => {
    const newRoomId = crypto.randomUUID();
    toast.success("Created a new collaborative room!");
    navigate(`/room/${newRoomId}`);
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    const trimmed = joinId.trim();
    if (!trimmed) {
      toast.error("Please enter a valid room ID to join.");
      return;
    }
    navigate(`/room/${trimmed}`);
  };

  return (
    <div className="workspace min-h-screen w-full overflow-y-auto">
      {/* Header */}
      <header className="animate-fade-up mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="brand-mark flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white">
            C
          </div>
          <span className="text-sm font-bold tracking-tight text-slate-900">
            Canvas.io
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-1.5 rounded-full border border-white/90 bg-white/85 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm backdrop-blur sm:flex">
            <span className="relative flex h-2 w-2">
              {serverReady && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  serverReady ? "bg-emerald-500" : "bg-amber-400"
                }`}
              />
            </span>
            {serverReady ? "Server live" : "Connecting…"}
          </div>

          <Link
            to="/draw"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-slate-800 active:scale-95"
          >
            Open Canvas
            <ArrowRight size={14} strokeWidth={2} />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="mx-auto w-full max-w-6xl px-6 pb-20 pt-8 sm:pt-14">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="animate-fade-up delay-100 mb-5 inline-flex items-center gap-1.5 rounded-full border border-teal-200/80 bg-white/80 px-3.5 py-1 text-[11px] font-semibold text-teal-700 shadow-sm backdrop-blur">
              <Sparkles size={12} strokeWidth={2.2} className="text-pink-500" />
              Real-time WebSockets · Gemini Vision AI Coach
            </div>

            <h1 className="animate-fade-up delay-200 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
              Sketch together.
              <br />
              <span className="text-gradient-playful">Think clearer.</span>
            </h1>

            <p className="animate-fade-up delay-300 mt-4 max-w-lg text-base leading-relaxed text-slate-600">
              A clean multiplayer whiteboard built with React, HTML5 Canvas,
              and Socket.IO. Spin up an instant URL-synced room in one
              click—sketch freely, collaborate live, and get ready for AI-guided
              drawing challenges.
            </p>

            <div className="animate-fade-up delay-400 mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCreateRoom}
                className="btn-gradient-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white"
              >
                <Plus size={17} strokeWidth={2.2} />
                Create Instant Room
              </button>

              <Link
                to="/draw"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/90 px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-white hover:text-teal-700 active:scale-[0.98]"
              >
                <PenTool size={16} strokeWidth={1.9} />
                Free Draw Solo
              </Link>
            </div>

            <form
              onSubmit={handleJoinSubmit}
              className="animate-fade-up delay-400 mt-6 flex max-w-md items-center gap-2 rounded-2xl border border-white/90 bg-white/90 p-1.5 shadow-[0_10px_28px_rgba(99,102,241,0.08)] backdrop-blur-xl transition-shadow focus-within:shadow-[0_12px_32px_rgba(99,102,241,0.14)]"
            >
              <input
                type="text"
                value={joinId}
                onChange={(e) => setJoinId(e.target.value)}
                placeholder="Paste a room ID to join…"
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-indigo-50 to-pink-50 px-3.5 py-2 text-xs font-semibold text-teal-700 transition-all hover:from-indigo-100 hover:to-pink-100"
              >
                Join
                <ArrowRight size={13} strokeWidth={2.2} />
              </button>
            </form>
          </div>

          {/* Animated SVG Canvas Preview */}
          <div className="animate-fade-up delay-300 relative">
            <div className="overflow-hidden rounded-3xl border border-white/90 bg-white/92 p-4 shadow-[0_24px_64px_rgba(99,102,241,0.14)] backdrop-blur-xl">
              <div className="mb-3 flex items-center justify-between px-1">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                  <Wifi size={10} className="text-emerald-500" />
                  /room/studio-demo
                </div>
              </div>

              <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-indigo-100/80 bg-white sm:h-72">
                <svg
                  viewBox="0 0 420 260"
                  className="h-full w-full"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-label="Animated preview of collaborative drawing canvas"
                >
                  {/* Blue wave stroke */}
                  <path
                    pathLength="1"
                    d="M38 188 C 90 88, 160 88, 205 152 C 250 216, 315 202, 382 82"
                    stroke="#4f46e5"
                    strokeWidth="6"
                    strokeLinecap="round"
                    className="animate-stroke-draw stroke-delay-1"
                  />
                  {/* Pink playful ribbon */}
                  <path
                    pathLength="1"
                    d="M62 76 Q 112 22, 164 74 T 260 66"
                    stroke="#ec4899"
                    strokeWidth="5"
                    strokeLinecap="round"
                    className="animate-stroke-draw stroke-delay-2"
                  />
                  {/* Amber sun circle */}
                  <circle
                    pathLength="1"
                    cx="128"
                    cy="168"
                    r="28"
                    stroke="#f59e0b"
                    strokeWidth="5"
                    fill="#fef3c7"
                    fillOpacity="0.55"
                    className="animate-stroke-draw stroke-delay-3"
                  />
                  {/* Emerald rounded box */}
                  <rect
                    pathLength="1"
                    x="274"
                    y="148"
                    width="84"
                    height="56"
                    rx="14"
                    stroke="#10b981"
                    strokeWidth="4.5"
                    fill="#d1fae5"
                    fillOpacity="0.5"
                    className="animate-stroke-draw stroke-delay-4"
                  />
                </svg>

                {/* Two playful floating collaborator badges */}
                <div className="animate-float-slow absolute right-7 top-11 flex items-center gap-1.5 rounded-full bg-indigo-600 px-2.5 py-1 text-[10px] font-semibold text-white shadow-md shadow-indigo-600/30">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                  Aarav drawing…
                </div>

                <div className="animate-float-alt absolute bottom-16 left-7 flex items-center gap-1.5 rounded-full bg-pink-500 px-2.5 py-1 text-[10px] font-semibold text-white shadow-md shadow-pink-500/30">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  Mira joined
                </div>

                {/* Mini colorful palette bar */}
                <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-slate-200/80 bg-white/95 px-3 py-1.5 shadow-sm">
                  <span className="h-3.5 w-3.5 rounded-full bg-indigo-600 ring-2 ring-indigo-200" />
                  <span className="h-3.5 w-3.5 rounded-full bg-pink-500" />
                  <span className="h-3.5 w-3.5 rounded-full bg-amber-400" />
                  <span className="h-3.5 w-3.5 rounded-full bg-emerald-500" />
                  <span className="h-3.5 w-3.5 rounded-full bg-sky-500" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mode / Feature Cards */}
        <section className="mt-16 grid gap-5 sm:grid-cols-3">
          <Link
            to="/draw"
            className="group animate-fade-up delay-200 rounded-2xl border border-sky-100 bg-white/88 p-6 shadow-[0_10px_28px_rgba(14,165,233,0.07)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:border-sky-300 hover:shadow-[0_16px_38px_rgba(14,165,233,0.14)]"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/25 transition-transform duration-200 group-hover:scale-105">
              <PenTool size={18} strokeWidth={1.9} />
            </div>
            <h2 className="text-sm font-bold text-slate-900">
              Free Draw Studio
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Jump straight onto a distraction-free HTML5 canvas with vibrant
              colors, brush sizes, eraser, and instant export.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-sky-600 group-hover:text-sky-700">
              Start drawing
              <ArrowRight size={13} strokeWidth={2.2} className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>

          <button
            type="button"
            onClick={handleCreateRoom}
            className="group animate-fade-up delay-300 rounded-2xl border border-emerald-100 bg-white/88 p-6 text-left shadow-[0_10px_28px_rgba(16,185,129,0.07)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-[0_16px_38px_rgba(16,185,129,0.14)]"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-md shadow-emerald-500/25 transition-transform duration-200 group-hover:scale-105">
              <Users size={18} strokeWidth={1.9} />
            </div>
            <h2 className="text-sm font-bold text-slate-900">
              URL-Synced Rooms
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Share a <code className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">/room/:id</code> link and watch strokes sync live over WebSockets with full drawing history.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 group-hover:text-emerald-700">
              Create room
              <ArrowRight size={13} strokeWidth={2.2} className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>

          <Link
            to="/draw?ai=1"
            className="group animate-fade-up delay-400 rounded-2xl border border-fuchsia-100 bg-white/88 p-6 shadow-[0_10px_28px_rgba(217,70,239,0.07)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:border-fuchsia-300 hover:shadow-[0_16px_38px_rgba(217,70,239,0.14)]"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-amber-500 text-white shadow-md shadow-pink-500/25 transition-transform duration-200 group-hover:scale-105">
                <Sparkles size={18} strokeWidth={1.9} />
              </div>
              <span className="rounded-full bg-gradient-to-r from-fuchsia-50 to-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-fuchsia-600 ring-1 ring-fuchsia-200/70">
                Live Now
              </span>
            </div>
            <h2 className="text-sm font-bold text-slate-900">
              AI Coach & Grading
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Step-by-step guided drawing prompts for kids and learners, plus
              instant Gemini Vision scores and tips.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-fuchsia-600 group-hover:text-fuchsia-700">
              Try AI Coach
              <ArrowRight size={13} strokeWidth={2.2} className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        </section>

        {/* Footer */}
        <footer className="mt-16 flex flex-col items-center justify-between gap-3 border-t border-slate-200/70 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            Canvas.io · Made with{" "}
            <span className="text-rose-500">♥</span> by Kashak
          </p>

          <div className="flex items-center gap-4">
            <a
              href="https://github.com/Kashak2004"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-teal-600"
            >
              GitHub
              <ExternalLink size={11} strokeWidth={1.8} />
            </a>
            <a
              href="https://www.linkedin.com/in/kashak-nonia"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-teal-600"
            >
              LinkedIn
              <ExternalLink size={11} strokeWidth={1.8} />
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default LandingPage;
