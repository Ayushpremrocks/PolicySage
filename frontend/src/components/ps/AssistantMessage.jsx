import { useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Check, CheckCircle2, Copy, ChevronDown, FileSearch, Loader2, MessageCircle, RotateCcw, SearchX, Unplug } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { AnswerText } from "./AnswerText";
import { Logo } from "./Bits";

const STATES = {
  no_evidence: { icon: SearchX, tone: "amber", title: "No relevant policy evidence found", text: "The published documents don't appear to cover this question, so no answer was given.", next: "Try naming the type of policy, or use words from the policy such as “exclusions” or “room rent”." },
  insufficient_evidence: { icon: FileSearch, tone: "amber", title: "Not enough evidence to answer reliably", text: "Some passages were found, but they don't clearly answer the question.", next: "Ask a narrower question, for example about one benefit or one exclusion." },
  conversational: { icon: MessageCircle, tone: "slate", title: "General reply", text: "This reply didn't use policy documents, so it has no citations." },
  offline: { icon: Unplug, tone: "slate", title: "The assistant can't answer this right now", text: "Live answers are temporarily unavailable.", next: "Try one of the suggested questions, or come back a little later." },
};
const tones = {
  amber: "border-amber-300/70 text-foreground dark:border-amber-500/40",
  slate: "border-border text-foreground",
  red: "border-destructive/50 text-foreground",
};

const StateBox = ({ s, testid, children }) => (
  <div data-testid={testid} className={`rounded-lg border-l-2 py-1 pl-4 ${tones[s.tone]}`}>
    <p className="flex items-center gap-2 text-sm font-medium"><s.icon size={15} className="text-muted-foreground" /> {s.title}</p>
    <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
    {s.next && <p className="mt-2 text-sm"><span className="font-semibold">Next: </span>{s.next}</p>}
    {children}
  </div>
);

const Progress = ({ stages }) => (
  <div data-testid="reasoning-progress-stepper" className="py-1" aria-live="polite">
    <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 size={14} className="animate-spin" />
      Researching. This can take a little while.
    </p>
    {stages.length > 0 && (
      <ol className="mt-3 space-y-1.5 border-l border-border pl-4">
        {stages.map((s, i) => {
          const current = i === stages.length - 1;
          return (
            <li key={`${s}-${i}`} className={`flex items-center gap-2 text-[13px] ${current ? "text-foreground" : "text-muted-foreground"}`}>
              {current ? <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" /> : <Check size={13} className="text-muted-foreground" />}{s}
            </li>
          );
        })}
      </ol>
    )}
  </div>
);

const HowFound = ({ trace, index }) => (
  <Collapsible className="border-t border-border pt-1">
    <CollapsibleTrigger data-testid={`how-found-accordion-${index}`} className="group flex w-full items-center gap-2 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground">
      <ChevronDown size={15} className="transition-transform group-data-[state=open]:rotate-180" /> How this answer was found
    </CollapsibleTrigger>
    <CollapsibleContent>
      {trace.length === 0 ? <p className="pb-2 text-[13px] text-muted-foreground">The backend didn't return trace details for this answer.</p> : (
        <ol className="mb-2 space-y-2 rounded-lg bg-muted/60 p-3" data-testid={`how-found-steps-${index}`}>
          {trace.map((t, i) => (
            <li key={i} className="flex gap-2.5 text-[13px]">
              <span className="font-mono text-muted-foreground/70">{i + 1}.</span>
              <span className="text-foreground/90">{t.label}{t.detail && <span className="block text-muted-foreground">{t.detail}</span>}</span>
            </li>
          ))}
        </ol>
      )}
    </CollapsibleContent>
  </Collapsible>
);

const CopyButton = ({ text, index }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* Clipboard access can be blocked; nothing else to do. */
    }
  };
  return (
    <button type="button" onClick={copy} data-testid={`copy-answer-button-${index}`} aria-label={copied ? "Answer copied" : "Copy answer"}
      className="ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
      {copied ? <Check size={13} className="text-emerald-600 dark:text-emerald-400" /> : <Copy size={13} />} {copied ? "Copied" : "Copy"}
    </button>
  );
};

export const AssistantMessage = ({ msg, index, activeCitation, onCite, onShowSources, onRetry, isDesktop }) => {
  const r = msg.result;
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} data-testid={`assistant-message-${index}`} className="space-y-3">
      {msg.pending && <Progress stages={msg.stages} />}
      {msg.error && (
        <StateBox testid={`error-state-${index}`} s={{ icon: AlertTriangle, tone: "red", title: "The request didn't go through", text: `${msg.error} No answer was produced.` }}>
          <button onClick={onRetry} data-testid={`retry-button-${index}`} className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-foreground px-3 py-1.5 text-xs font-medium text-background transition-opacity hover:opacity-85"><RotateCcw size={13} /> Try again</button>
        </StateBox>
      )}
      {r && STATES[r.status] && <StateBox s={STATES[r.status]} testid={`status-${r.status}-${index}`} />}
      {r && r.answer && (
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground"><Logo size={16} /> <span className="font-medium text-foreground">PolicySage</span><CopyButton text={r.answer} index={index} /></div>
          {r.status === "answered" && r.citations.length > 0 && (
            <p className="mb-2 inline-flex items-center gap-1.5 text-xs text-primary" data-testid={`grounded-badge-${index}`}>
              <CheckCircle2 size={12} /> Based on {r.citations.length} policy {r.citations.length === 1 ? "passage" : "passages"}
            </p>
          )}
          <AnswerText text={r.answer} msgIndex={index} ids={r.citations.map((c) => c.id)} activeId={activeCitation} onCite={onCite} />
          {r.limitations.length > 0 && (
            <ul className="mt-4 space-y-1 border-l-2 border-border pl-3 text-[13px] text-muted-foreground" data-testid={`limitations-${index}`}>
              {r.limitations.map((l) => <li key={l}><span className="font-semibold text-foreground/80">Note: </span>{l}</li>)}
            </ul>
          )}
          {r.citations.length > 0 && !isDesktop && (
            <button onClick={onShowSources} data-testid={`view-sources-button-${index}`} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md border border-input py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted">
              <FileSearch size={15} /> View {r.citations.length} {r.citations.length === 1 ? "source" : "sources"}
            </button>
          )}
          <div className="mt-3"><HowFound trace={r.trace} index={index} /></div>
        </div>
      )}
      {r && !r.answer && r.trace.length > 0 && <HowFound trace={r.trace} index={index} />}
    </motion.div>
  );
};
