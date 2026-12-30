import { useState } from "react";
import {
  Award,
  CheckCircle2,
  Circle,
  Lightbulb,
  Loader2,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { useToast } from "./ToastProvider";

const API_BASE = import.meta.env.VITE_BACKEND_URL
  ? import.meta.env.VITE_BACKEND_URL.replace(/\/+$/, "")
  : "";

const QUICK_PROMPTS = [
  "Smiling Cat",
  "Rocket Ship",
  "Cute House",
  "Sun & Clouds",
  "Water Cycle",
  "Friendly Robot",
];

function AICoachPanel({
  isOpen = false,
  onClose,
  onCaptureCanvas,
  currentRoom = null,
  artistName = "Artist",
}) {
  const toast = useToast();
  const [topic, setTopic] = useState("Smiling Cat");
  const [difficulty, setDifficulty] = useState("easy");
  const [activeTab, setActiveTab] = useState("guide"); // "guide" | "grade"

  const [guideLoading, setGuideLoading] = useState(false);
  const [guide, setGuide] = useState(null);
  const [checkedSteps, setCheckedSteps] = useState({});

  const [gradeLoading, setGradeLoading] = useState(false);
  const [gradeResult, setGradeResult] = useState(null);

  if (!isOpen) return null;

  const toggleStep = (stepNum) => {
    setCheckedSteps((prev) => ({
      ...prev,
      [stepNum]: !prev[stepNum],
    }));
  };

  const handleGenerateGuide = async (overrideTopic) => {
    const chosenTopic = (overrideTopic ?? topic).trim();
    if (!chosenTopic) {
      toast.error("Enter what you want to draw first!");
      return;
    }

    setTopic(chosenTopic);
    setActiveTab("guide");
    setGuideLoading(true);
    setCheckedSteps({});

    try {
      const res = await fetch(`${API_BASE}/api/ai/guide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: chosenTopic, difficulty }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not load AI guide.");
      }

      setGuide(data);
      toast.success(`Guide ready for "${data.topic || chosenTopic}"!`);
    } catch (err) {
      toast.error(err.message || "AI Guide failed.");
    } finally {
      setGuideLoading(false);
    }
  };

  const handleGradeDrawing = async () => {
    if (!onCaptureCanvas) {
      toast.error("Canvas is not ready yet.");
      return;
    }

    const imageBase64 = onCaptureCanvas();
    if (!imageBase64) {
      toast.error("Could not capture the canvas.");
      return;
    }

    setActiveTab("grade");
    setGradeLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/ai/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          topic: topic.trim() || "free drawing",
          roomId: currentRoom,
          artistName,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not grade drawing.");
      }

      setGradeResult(data);
      toast.success(`Scored ${data.score}/100 (${data.grade})!`);
    } catch (err) {
      toast.error(err.message || "AI Grading failed.");
    } finally {
      setGradeLoading(false);
    }
  };

  const completedCount = guide?.steps
    ? guide.steps.filter((s) => checkedSteps[s.step]).length
    : 0;
  const totalSteps = guide?.steps?.length || 0;

  const scoreTone =
    !gradeResult
      ? ""
      : gradeResult.score >= 80
        ? "from-emerald-500 to-teal-500"
        : gradeResult.score >= 60
          ? "from-indigo-500 to-purple-500"
          : "from-amber-500 to-orange-500";

  return (
    <aside className="animate-toast-in fixed bottom-5 right-5 top-20 z-30 flex w-[calc(100vw-40px)] max-w-sm flex-col overflow-hidden rounded-3xl border border-white/90 bg-white/95 shadow-[0_22px_60px_rgba(99,102,241,0.16)] backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 via-indigo-500 to-amber-400 text-white shadow-sm">
            <Sparkles size={17} strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-slate-900">
              AI Drawing Coach
            </h2>
            <p className="text-[11px] text-slate-400">
              Powered by Gemini Vision
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI Coach"
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <X size={17} strokeWidth={2} />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {/* Prompt input */}
        <label
          htmlFor="ai-topic"
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-400"
        >
          What are we drawing?
        </label>
        <input
          id="ai-topic"
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleGenerateGuide();
          }}
          placeholder="e.g. smiling cat, solar system…"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-100"
        />

        {/* Quick prompts */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleGenerateGuide(preset)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-all ${
                topic === preset
                  ? "bg-indigo-100 text-indigo-700"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
              }`}
            >
              {preset}
            </button>
          ))}
        </div>

        {/* Difficulty selector */}
        <div className="mt-3.5 flex items-center gap-1.5 rounded-xl bg-slate-100 p-1">
          {["easy", "medium", "hard"].map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setDifficulty(lvl)}
              className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold capitalize transition-all ${
                difficulty === lvl
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        {/* Action buttons */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={guideLoading}
            onClick={() => handleGenerateGuide()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-slate-800 disabled:opacity-60"
          >
            {guideLoading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Wand2 size={14} />
            )}
            Guide Me
          </button>

          <button
            type="button"
            disabled={gradeLoading}
            onClick={handleGradeDrawing}
            className="btn-gradient-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            {gradeLoading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Award size={14} />
            )}
            Grade Art
          </button>
        </div>

        {/* Result Tabs */}
        {(guide || gradeResult) && (
          <div className="mt-5 flex border-b border-slate-100">
            <button
              type="button"
              onClick={() => setActiveTab("guide")}
              className={`flex-1 border-b-2 pb-2 text-xs font-semibold transition-colors ${
                activeTab === "guide"
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              Step Guide
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("grade")}
              className={`flex-1 border-b-2 pb-2 text-xs font-semibold transition-colors ${
                activeTab === "grade"
                  ? "border-pink-500 text-pink-600"
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              AI Score
            </button>
          </div>
        )}

        {/* Step Guide Content */}
        {activeTab === "guide" && guide && !guideLoading && (
          <div className="mt-4 space-y-3">
            {guide.encouragement && (
              <p className="rounded-xl bg-indigo-50/70 px-3 py-2 text-xs leading-relaxed text-indigo-800">
                {guide.encouragement}
              </p>
            )}

            {totalSteps > 0 && (
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-slate-500">
                  <span>Progress</span>
                  <span>
                    {completedCount}/{totalSteps} steps
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300"
                    style={{
                      width: `${totalSteps ? (completedCount / totalSteps) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              {guide.steps?.map((item) => {
                const done = Boolean(checkedSteps[item.step]);
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => toggleStep(item.step)}
                    className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition-all ${
                      done
                        ? "border-emerald-200 bg-emerald-50/60"
                        : "border-slate-200/80 bg-white hover:border-indigo-200"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2
                        size={17}
                        className="mt-0.5 shrink-0 text-emerald-500"
                      />
                    ) : (
                      <Circle
                        size={17}
                        className="mt-0.5 shrink-0 text-slate-300"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p
                          className={`text-xs font-semibold ${
                            done
                              ? "text-emerald-800 line-through"
                              : "text-slate-800"
                          }`}
                        >
                          {item.step}. {item.title}
                        </p>
                        {item.colorTip && (
                          <span
                            title={`Suggested color: ${item.colorTip}`}
                            className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-slate-200"
                            style={{ backgroundColor: item.colorTip }}
                          />
                        )}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                        {item.hint}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Grade Result Content */}
        {activeTab === "grade" && gradeResult && !gradeLoading && (
          <div className="mt-4 space-y-3">
            <div
              className={`flex items-center gap-3.5 rounded-2xl bg-gradient-to-r p-4 text-white shadow-md ${scoreTone}`}
            >
              <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
                <span className="text-xl font-extrabold leading-none">
                  {gradeResult.score}
                </span>
                <span className="text-[10px] font-semibold opacity-90">
                  /100
                </span>
              </div>
              <div className="min-w-0">
                <span className="inline-block rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold">
                  Grade {gradeResult.grade}
                </span>
                <p className="mt-1 text-sm font-bold leading-snug">
                  {gradeResult.verdict}
                </p>
              </div>
            </div>

            {gradeResult.strengths?.length > 0 && (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
                <p className="text-[11px] font-bold text-emerald-700">
                  What looks great
                </p>
                <ul className="mt-1.5 space-y-1 text-[11px] text-slate-600">
                  {gradeResult.strengths.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2
                        size={13}
                        className="mt-0.5 shrink-0 text-emerald-500"
                      />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {gradeResult.tips?.length > 0 && (
              <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-3">
                <p className="text-[11px] font-bold text-amber-700">
                  Tips to level up
                </p>
                <ul className="mt-1.5 space-y-1 text-[11px] text-slate-600">
                  {gradeResult.tips.map((t, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <Lightbulb
                        size={13}
                        className="mt-0.5 shrink-0 text-amber-500"
                      />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {gradeResult.nextChallenge && (
              <button
                type="button"
                onClick={() => handleGenerateGuide(gradeResult.nextChallenge)}
                className="w-full rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
              >
                Next Challenge: {gradeResult.nextChallenge} →
              </button>
            )}
          </div>
        )}

        {/* Loading skeleton */}
        {(guideLoading || gradeLoading) && (
          <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-slate-100 bg-slate-50/70 py-8 text-center">
            <Loader2 size={22} className="animate-spin text-indigo-500" />
            <p className="mt-2 text-xs font-medium text-slate-600">
              {gradeLoading
                ? "Gemini Vision is looking at your art…"
                : "Building your step-by-step guide…"}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}

export default AICoachPanel;
