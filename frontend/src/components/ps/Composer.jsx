import { useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2 } from "lucide-react";

const MAX_CHARS = 3000;

export const Composer = ({ onSend, busy, large = false }) => {
  const [text, setText] = useState("");
  const ref = useRef(null);

  // Grow the textarea with its content, up to the max-height set in CSS.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [text]);

  const submit = (e) => {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy || q.length > MAX_CHARS) return;
    onSend(q);
    setText("");
  };
  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
  };
  const tooLong = text.length > MAX_CHARS;
  return (
    <div>
      <form onSubmit={submit} data-testid="question-composer"
        className={`group relative flex items-end gap-2 rounded-xl border bg-card p-1.5 transition-colors focus-within:border-foreground/40 ${tooLong ? "border-destructive" : "border-input"} ${large ? "shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.12)]" : ""}`}>
        <label htmlFor="question" className="sr-only">Your insurance question</label>
        <textarea id="question" ref={ref} rows={large ? 2 : 1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey}
          data-testid="question-textarea" placeholder="Ask about an insurance policy…"
          className="scrollbar-thin max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] text-foreground outline-none placeholder:text-muted-foreground" />
        <button type="submit" disabled={busy || !text.trim() || tooLong} data-testid="send-question-button" aria-label="Ask question"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-foreground text-background transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <ArrowUp size={16} />}
        </button>
      </form>
      <p className={`mt-2 px-1 text-[11px] ${tooLong ? "text-destructive" : "text-muted-foreground/80"}`}>
        {tooLong ? `Questions can be up to ${MAX_CHARS} characters (${text.length} now).` : <>Press <kbd className="font-mono">Enter</kbd> to ask, <kbd className="font-mono">Shift + Enter</kbd> for a new line.</>}
      </p>
    </div>
  );
};
