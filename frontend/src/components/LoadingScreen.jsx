import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";

function LoadingScreen({ serverReady = false, elapsedMs = 0, onContinueSolo }) {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!serverReady) return;
    setFading(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 380);
    return () => window.clearTimeout(timer);
  }, [serverReady]);

  if (!visible) return null;

  const isWaking = !serverReady && elapsedMs >= 2500;
  const canSkip = !serverReady && elapsedMs >= 4000;

  let statusLabel = "Connecting to drawing server…";
  let subLabel = "Setting up real-time canvas sync";

  if (serverReady) {
    statusLabel = "Server is awake and ready!";
    subLabel = "Opening Canvas.io…";
  } else if (isWaking) {
    statusLabel = "Waking up Render server…";
    subLabel = "Free-tier cold starts usually take 20–40 seconds";
  }

  return (
    <div
      className={`
        workspace
        fixed
        inset-0
        z-[90]
        flex
        flex-col
        items-center
        justify-center
        px-6
        transition-opacity
        duration-300
        ${fading ? "pointer-events-none opacity-0" : "opacity-100"}
      `}
    >
      <div className="animate-fade-up flex w-full max-w-sm flex-col items-center rounded-3xl border border-white/90 bg-white/90 p-8 text-center shadow-[0_22px_55px_rgba(99,102,241,0.12)] backdrop-blur-xl">
        <div className="relative mb-5 flex h-16 w-16 items-center justify-center">
          {!serverReady && (
            <span className="absolute inset-0 animate-ping rounded-2xl bg-indigo-400/25" />
          )}
          <div className="brand-mark relative flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-bold tracking-tight text-white">
            C
          </div>
          <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-white shadow-sm">
            {serverReady ? (
              <CheckCircle2 size={16} className="text-emerald-500" />
            ) : (
              <Sparkles size={13} className="animate-pulse text-pink-500" />
            )}
          </span>
        </div>

        <h1 className="text-lg font-bold tracking-tight text-slate-900">
          Canvas.io
        </h1>

        <p className="mt-2 text-sm font-medium text-slate-700">{statusLabel}</p>
        <p className="mt-1 text-xs text-slate-400">{subLabel}</p>

        {/* Playful bouncing paint dots */}
        {!serverReady && (
          <div className="mt-4 flex items-center gap-2" aria-hidden="true">
            <span className="animate-dot-1 h-2.5 w-2.5 rounded-full bg-indigo-500" />
            <span className="animate-dot-2 h-2.5 w-2.5 rounded-full bg-pink-500" />
            <span className="animate-dot-3 h-2.5 w-2.5 rounded-full bg-amber-400" />
          </div>
        )}

        <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              serverReady
                ? "w-full bg-gradient-to-r from-emerald-400 to-teal-500"
                : "progress-rainbow"
            }`}
          />
        </div>

        {canSkip && (
          <button
            type="button"
            onClick={() => {
              setFading(true);
              window.setTimeout(() => {
                setVisible(false);
                onContinueSolo?.();
              }, 200);
            }}
            className="mt-6 inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2 text-xs font-semibold text-indigo-700 transition-all hover:bg-indigo-100/80"
          >
            Continue in Solo Mode
            <ArrowRight size={14} strokeWidth={2} />
          </button>
        )}
      </div>
    </div>
  );
}

export default LoadingScreen;
