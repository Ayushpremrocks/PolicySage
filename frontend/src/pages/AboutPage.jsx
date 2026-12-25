import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Header } from "../components/ps/Header";
import { Footer } from "../components/ps/Footer";
import { ArchitectureDiagram } from "../components/ps/ArchitectureDiagram";
import { LINKS } from "../lib/config";

const capabilities = [
  ["Hybrid search", "Semantic search finds policy text by meaning. BM25 catches exact terms like “room rent” or a policy code. Both are fused and reranked."],
  ["Evidence grading", "Passages are graded before anything is written. Weak evidence leads to more research, not a confident guess."],
  ["Citations you can open", "Every claim points to a numbered source: the excerpt, the page, and a link to the original PDF."],
  ["Official web fallback", "When documents fall short, it can search selected official sites and retry with a rewritten query, within strict budgets."],
  ["Asks before assuming", "Missing the insurer or plan? It asks, instead of answering for a policy you don't have."],
  ["Document lifecycle", "Admins upload, review, approve, replace and withdraw PDFs. Only published revisions are ever searched."],
];

const flow = [
  ["Route", "Read the question and conversation; answer directly, ask for details, or research."],
  ["Retrieve", "Split complex questions into focused searches over pgvector and BM25, then fuse and rerank."],
  ["Grade", "Check whether the passages actually answer the question, and which ones support it."],
  ["Research", "If evidence is thin, search official sources or rewrite the query, within retry and token limits."],
  ["Answer", "Write the answer with citation IDs that are validated against the evidence supplied."],
];

const stack = [
  ["Interface", "React 19, Tailwind CSS, Radix UI"],
  ["API & agent", "FastAPI with streamed events, LangGraph, Google Gemini"],
  ["Retrieval", "pgvector, BM25 (lakebase_text), reciprocal rank fusion, MiniLM cross-encoder"],
  ["Ingestion", "Docling, semantic chunking, gemini-embedding-001"],
  ["Data", "Neon Postgres, Neon Object Storage"],
  ["Hosting", "Modal: web app plus an ingestion job every five minutes"],
];

const decisions = [
  ["Hybrid search over pure vectors", "Embeddings handle paraphrased questions; BM25 handles exact keywords and identifiers that embeddings miss. Fusing and reranking both beats either alone."],
  ["One database for everything", "Revisions, passages, vectors and the BM25 index all live in Neon Postgres: one backup, one connection string, nothing to keep in sync."],
  ["Controlled publication", "Retrieval is restricted to eligible revisions, so questions never hit withdrawn or unapproved versions of a policy."],
  ["Practical safeguards", "Request and token budgets cap cost. Web queries get best-effort redaction of personal details, and cached answers are checked against current revisions."],
];

const fade = {
  initial: { opacity: 0, y: 8 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-40px" },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
};

const Section = ({ label, children, testid }) => (
  <motion.section {...fade} data-testid={testid} className="grid gap-4 border-t border-border py-12 md:grid-cols-[180px_1fr] md:gap-10">
    <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground md:pt-1.5">{label}</h2>
    <div>{children}</div>
  </motion.section>
);

const linkCls = "inline-flex items-center gap-1 text-sm text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground";

export default function AboutPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-16" data-testid="about-page">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="pb-14 pt-10 sm:pt-16">
          <Link to="/" data-testid="about-back-link" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft size={14} aria-hidden="true" /> Back to chat
          </Link>
          <h1 className="font-serif mt-10 max-w-3xl text-[2.75rem] leading-[1.05] text-foreground sm:text-6xl">
            Insurance answers you can <em>check</em>.
          </h1>
          <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-muted-foreground" data-testid="about-overview">
            Policy documents are long and easy to misread. PolicySage is an agentic RAG assistant for Indian insurance:
            you ask in plain English, it researches the published policies, and every answer points back to the passage it came from.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/" data-testid="about-top-live-demo-button"
              className="inline-flex items-center gap-2 rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85">
              Try it <ArrowRight size={14} aria-hidden="true" />
            </Link>
            {LINKS.github && <a href={LINKS.github} target="_blank" rel="noopener noreferrer" data-testid="about-top-github-link" className={linkCls}>Source on GitHub <ArrowUpRight size={13} aria-hidden="true" /></a>}
            {LINKS.author && <a href={LINKS.author} target="_blank" rel="noopener noreferrer" data-testid="about-top-author-link" className="text-sm text-muted-foreground transition-colors hover:text-foreground">by @{LINKS.authorName}</a>}
          </div>
        </motion.div>

        <Section label="What it does" testid="about-capabilities">
          <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
            {capabilities.map(([title, text]) => (
              <div key={title}>
                <dt className="text-[15px] font-medium text-foreground">{title}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section label="How it answers">
          <ol className="space-y-5">
            {flow.map(([title, text], i) => (
              <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-2">
                <span className="font-mono text-xs text-muted-foreground pt-0.5">{String(i + 1).padStart(2, "0")}</span>
                <p className="text-sm leading-relaxed text-muted-foreground"><span className="font-medium text-foreground">{title}.</span> {text}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section label="Architecture">
          <p className="mb-6 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Ingestion runs separately from question answering. A background worker parses, chunks, embeds and indexes PDFs,
            while LangGraph coordinates research that retrieves, grades and refines evidence before answering.
          </p>
          <ArchitectureDiagram />
        </Section>

        <Section label="Stack">
          <dl className="divide-y divide-border border-y border-border">
            {stack.map(([area, tools]) => (
              <div key={area} className="grid gap-1 py-3 sm:grid-cols-[140px_1fr]">
                <dt className="text-sm text-muted-foreground">{area}</dt>
                <dd className="text-sm text-foreground">{tools}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section label="Decisions" testid="about-decisions">
          <div className="space-y-6">
            {decisions.map(([title, text]) => (
              <div key={title}>
                <h3 className="text-[15px] font-medium text-foreground">{title}</h3>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section label="Limitations" testid="about-limitations">
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Answers depend on the published documents and selected official sources, and can be incomplete or wrong.
            Policy terms vary by product and revision, so check important details against the original policy.
            This is not financial or legal advice.
          </p>
        </Section>

        <motion.div {...fade} className="flex flex-wrap items-baseline justify-between gap-4 border-t border-border pt-12">
          <p className="font-serif text-3xl text-foreground sm:text-4xl">Ask it something.</p>
          <div className="flex items-center gap-6">
            <Link to="/" data-testid="about-bottom-live-demo-button" className={linkCls}>Open chat <ArrowRight size={13} aria-hidden="true" /></Link>
            {LINKS.github && <a href={LINKS.github} target="_blank" rel="noopener noreferrer" data-testid="about-bottom-github-link" className={linkCls}>GitHub <ArrowUpRight size={13} aria-hidden="true" /></a>}
          </div>
        </motion.div>
      </main>
      <Footer />
    </div>
  );
}
