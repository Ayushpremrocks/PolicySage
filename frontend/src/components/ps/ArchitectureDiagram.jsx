import { ArrowDown, ArrowRight } from "lucide-react";

const Node = ({ title, role, accent }) => (
  <div className={`rounded-md border bg-card px-3 py-2.5 ${accent ? "border-primary/50" : "border-border"}`}>
    <p className={`text-sm font-medium ${accent ? "text-primary" : "text-foreground"}`}>{title}</p>
    {role && <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{role}</p>}
  </div>
);

const Arrow = () => (
  <div className="flex items-center justify-center text-muted-foreground/50" aria-hidden="true">
    <ArrowDown size={14} className="md:hidden" /><ArrowRight size={14} className="hidden md:block" />
  </div>
);

const Lane = ({ label, steps, testid }) => (
  <div data-testid={testid}>
    <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
    <div className="grid gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch">
      {steps.flatMap((s, i) => [<Node key={s.title} {...s} />, i < steps.length - 1 && <Arrow key={`a${i}`} />]).filter(Boolean)}
    </div>
  </div>
);

export const ArchitectureDiagram = () => (
  <figure data-testid="architecture-diagram" className="rounded-lg border border-border p-4 sm:p-6">
    <div className="space-y-6">
      <Lane label="Ingestion · background" testid="diagram-ingestion-lane" steps={[
        { title: "Upload PDFs", role: "Originals go to Neon Object Storage; revisions are registered" },
        { title: "Process", role: "Worker parses with Docling, chunks, embeds with Gemini" },
        { title: "Index", role: "Passages stored for pgvector and BM25 search" },
      ]} />
      <div className="flex items-center gap-3 border-y border-dashed border-border py-3" data-testid="diagram-postgres">
        <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-foreground">Neon Postgres</span>
        <p className="text-xs leading-snug text-muted-foreground">Tracks revisions and publication status. Retrieval only sees eligible revisions.</p>
      </div>
      <Lane label="Question answering · live" testid="diagram-question-lane" steps={[
        { title: "Route", role: "LangGraph picks a path and can split the question" },
        { title: "Retrieve & grade", role: "Hybrid search, fusion, reranking, evidence grading" },
        { title: "Answer", role: "Gemini writes it with validated citations, or explains the gap", accent: true },
      ]} />
      <div className="grid gap-3 text-xs leading-snug text-muted-foreground md:grid-cols-2" aria-label="Conditional question-answering paths">
        <p><span className="font-medium text-foreground">Direct path.</span> Greetings and questions missing key details get a reply or a clarifying question without retrieval.</p>
        <p><span className="font-medium text-foreground">Weak evidence.</span> Search selected official websites when allowed, rewrite the query within retry and token budgets, and disclose limitations if evidence stays thin.</p>
      </div>
    </div>
    <figcaption className="mt-5 text-xs text-muted-foreground/80">Simplified. Modules, graph nodes and API routes are left out.</figcaption>
  </figure>
);
