import { ExternalLink } from "lucide-react";

function SocialFooter() {
  return (
    <div className="text-right">
      <p className="text-xs font-semibold tracking-tight text-slate-600">
        Canvas.io
      </p>

      <p className="mt-0.5 text-[11px] text-slate-400">
        Made with <span className="text-rose-400">♥</span> by Kashak
      </p>

      <div className="mt-2 flex items-center justify-end gap-3">
        <a
          href="https://github.com/Kashak2004"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
          title="GitHub"
          className="
            flex
            items-center
            gap-1
            text-[11px]
            text-slate-400
            transition-colors
            duration-150
            hover:text-teal-700
          "
        >
          GitHub
          <ExternalLink size={10} strokeWidth={1.8} />
        </a>

        <a
          href="https://www.linkedin.com/in/kashak-nonia"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LinkedIn"
          title="LinkedIn"
          className="
            flex
            items-center
            gap-1
            text-[11px]
            text-slate-400
            transition-colors
            duration-150
            hover:text-teal-700
          "
        >
          LinkedIn
          <ExternalLink size={10} strokeWidth={1.8} />
        </a>
      </div>
    </div>
  );
}

export default SocialFooter;
