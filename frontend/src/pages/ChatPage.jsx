import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Header } from "../components/ps/Header";
import { Composer } from "../components/ps/Composer";
import { AssistantMessage } from "../components/ps/AssistantMessage";
import { SourcesList } from "../components/ps/Sources";
import { Footer } from "../components/ps/Footer";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "../components/ui/drawer";
import { askQuestion } from "../lib/api";
import { exampleQuestions } from "../lib/examples";
import { useIsDesktop } from "../hooks/use-desktop";

let nextId = 1;

const Welcome = ({ onSend, busy }) => (
  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}
    className="mx-auto w-full max-w-2xl px-5 pb-10 pt-12 sm:pt-20" data-testid="welcome-panel">
    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Indian insurance · policy Q&amp;A</p>
    <h1 className="font-serif mt-4 text-[2.6rem] leading-[1.05] text-foreground sm:text-[3.4rem]">
      Ask your policy.<br /><em className="text-muted-foreground">Check the source.</em>
    </h1>
    <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
      PolicySage searches published policy documents, weighs the evidence, and cites the exact passage behind every answer. If the documents don't say, it tells you.
    </p>
    <div className="mt-8"><Composer onSend={onSend} busy={busy} large /></div>
    <div className="mt-10">
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Try</p>
      <ul className="mt-3 border-t border-border">
        {exampleQuestions.map((q, i) => (
          <li key={q} className="border-b border-border">
            <button onClick={() => onSend(q)} disabled={busy} data-testid={`example-question-chip-${i}`}
              className="group flex w-full items-center gap-4 py-3 text-left text-sm text-foreground/80 transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50">
              <span className="font-mono text-[11px] text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1">{q}</span>
              <ArrowRight size={14} className="-translate-x-1 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  </motion.div>
);

const EmptySources = () => (
  <div className="flex h-full flex-col justify-end p-6" data-testid="sources-empty">
    <p className="font-serif text-2xl text-foreground">Sources</p>
    <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
      Cited passages show up here with their page number and a link to the original PDF. Click a marker like <span className="rounded border border-border px-1 font-mono text-[11px] text-primary">K1</span> in an answer to jump to it.
    </p>
  </div>
);

export default function ChatPage() {
  const [messages, setMessages] = useState([]);
  const [active, setActive] = useState({ msgId: null, citeId: null });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isDesktop = useIsDesktop();
  const endRef = useRef(null);

  useEffect(() => {
    const el = endRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  const patch = (id, data) => setMessages((m) => m.map((x) => (x.id === id ? { ...x, ...data } : x)));
  const busy = messages.some((m) => m.pending);

  const run = async (id, question, history) => {
    try {
      const result = await askQuestion({
        question,
        history,
        onStage: (s) => setMessages((m) => m.map((x) => (x.id === id && x.stages.at(-1) !== s ? { ...x, stages: [...x.stages, s] } : x))),
      });
      patch(id, { pending: false, result });
      if (result.citations.length) setActive({ msgId: id, citeId: null });
    } catch (e) {
      patch(id, { pending: false, error: e.message || "The request failed." });
    }
  };

  const send = (question) => {
    const history = messages.filter((m) => m.result?.answer?.trim())
      .map((m) => ({ question: m.question, answer: m.result.answer.slice(0, 4000) }))
      .slice(-4);
    const userId = nextId++;
    const id = nextId++;
    setMessages((m) => [...m, { id: userId, role: "user", text: question }, { id, role: "assistant", question, history, pending: true, stages: [] }]);
    run(id, question, history);
  };

  const retry = (msg) => {
    patch(msg.id, { pending: true, error: null, stages: [] });
    run(msg.id, msg.question, msg.history);
  };

  const cite = (msgId, citeId) => {
    setActive({ msgId, citeId });
    if (!isDesktop) setDrawerOpen(true);
  };

  const activeMsg = messages.find((m) => m.id === active.msgId);
  const citations = activeMsg?.result?.citations ?? [];
  const answerNumber = messages.filter((m) => m.role === "assistant").findIndex((m) => m.id === active.msgId) + 1;

  return (
    <div className="min-h-[100dvh] bg-background">
      <Header />
      <div className="mx-auto grid h-[calc(100dvh-3.5rem)] w-full max-w-7xl gap-4 p-0 sm:p-4 lg:grid-cols-12">
        <section className="flex min-h-0 flex-col overflow-hidden bg-card sm:rounded-xl sm:border sm:border-border lg:col-span-7" data-testid="chat-panel">
          <div ref={endRef} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto" data-testid="chat-messages-container">
            {messages.length === 0 ? <Welcome onSend={send} busy={busy} /> : (
              <div className="mx-auto max-w-2xl space-y-6 px-4 py-6">
                {messages.map((m, i) => m.role === "user" ? (
                  <div key={m.id} data-testid={`user-message-${i}`} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-muted px-4 py-2.5 text-[15px] text-foreground">{m.text}</div>
                ) : (
                  <AssistantMessage key={m.id} msg={m} index={i} isDesktop={isDesktop}
                    activeCitation={active.msgId === m.id ? active.citeId : null}
                    onCite={(cid) => cite(m.id, cid)} onRetry={() => retry(m)}
                    onShowSources={() => { setActive({ msgId: m.id, citeId: null }); setDrawerOpen(true); }} />
                ))}
              </div>
            )}
          </div>
          {messages.length > 0 && (
            <div className="border-t border-border p-3 sm:p-4">
              <div className="mx-auto max-w-2xl"><Composer onSend={send} busy={busy} /></div>
            </div>
          )}
        </section>
        <aside className="hidden min-h-0 flex-col overflow-hidden rounded-xl border border-border lg:col-span-5 lg:flex" data-testid="sources-side-panel">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Sources</h2>
            {citations.length > 0 && <span className="text-xs text-muted-foreground" data-testid="sources-panel-caption">{citations.length} cited in answer {answerNumber}</span>}
          </div>
          <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-4">
            {citations.length ? <SourcesList citations={citations} activeId={active.citeId} scope="panel" onSelect={(cid) => setActive((a) => ({ ...a, citeId: cid }))} /> : <EmptySources />}
          </div>
        </aside>
      </div>
      <Footer />
      {!isDesktop && (
        <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
          <DrawerContent data-testid="sources-drawer" className="max-h-[85dvh]">
            <DrawerHeader className="text-left">
              <DrawerTitle>Sources</DrawerTitle>
              <DrawerDescription>{citations.length} cited in this answer. Tap a source to highlight it.</DrawerDescription>
            </DrawerHeader>
            <div className="overflow-y-auto px-4 pb-6">
              <SourcesList citations={citations} activeId={active.citeId} scope="drawer" onSelect={(cid) => setActive((a) => ({ ...a, citeId: cid }))} />
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </div>
  );
}
