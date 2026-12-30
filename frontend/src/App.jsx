import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import LoadingScreen from "./components/LoadingScreen";
import { ToastProvider } from "./components/ToastProvider";
import LandingPage from "./pages/LandingPage";
import WorkspacePage from "./pages/WorkspacePage";

const HEALTH_URL = import.meta.env.VITE_BACKEND_URL
  ? `${import.meta.env.VITE_BACKEND_URL.replace(/\/$/, "")}/health`
  : "/health";

function App() {
  const [serverReady, setServerReady] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [skippedLoader, setSkippedLoader] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const startedAt = Date.now();

    const ticker = window.setInterval(() => {
      if (!cancelled) {
        setElapsedMs(Date.now() - startedAt);
      }
    }, 500);

    const checkHealth = async () => {
      while (!cancelled) {
        try {
          const controller = new AbortController();
          const timeoutId = window.setTimeout(() => controller.abort(), 8000);
          const res = await fetch(HEALTH_URL, {
            method: "GET",
            signal: controller.signal,
            cache: "no-store",
          });
          window.clearTimeout(timeoutId);

          if (res.ok && !cancelled) {
            setServerReady(true);
            window.clearInterval(ticker);
            return;
          }
        } catch {
          // Backend may still be waking up on Render free tier — retry shortly
        }

        await new Promise((resolve) => window.setTimeout(resolve, 2500));
      }
    };

    checkHealth();

    return () => {
      cancelled = true;
      window.clearInterval(ticker);
    };
  }, []);

  return (
    <BrowserRouter>
      <ToastProvider>
        {!skippedLoader && (
          <LoadingScreen
            serverReady={serverReady}
            elapsedMs={elapsedMs}
            onContinueSolo={() => setSkippedLoader(true)}
          />
        )}

        <Routes>
          <Route path="/" element={<LandingPage serverReady={serverReady} />} />
          <Route path="/draw" element={<WorkspacePage />} />
          <Route path="/room/:roomId" element={<WorkspacePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
