export type Year = { y: number; c: number; a: number; n: number; r: number };
export type Person = { name: string; c: number; from: number; to: number; gap?: [number, number] };
export type Totals = {
  commits: number | null; contributors: number | null; merged: number | null; closedUnmerged: number | null;
  openPRs: number | null; openIssues: number | null; closedIssues: number | null; gfi: number | null; help: number | null;
};
export type Ctx = {
  owner: string; repo: string; url: string; desc: string | null; stars: number; forks: number; lang: string | null;
  license: string | null; created: number; branch: string; topics: string[]; langBasis?: string;
  languages: { name: string; pct: number }[]; totals: Totals; years: Year[];
  team: { busAll?: number | null; busRecent?: number | null; recentFrom?: number; top?: Person[] };
  files?: { found: string[] }; statsPending?: boolean; sources?: string;
  issues?: Issue[]; issuesAt?: string;
};
/** An open, unassigned GitHub issue as collected by api/repo.js. */
export type Issue = { n: number; t: string; labels: string[]; c: number; u: string };
/** Groq's match of an issue to a level. */
export type IssuePick = { n: number; lvl: number; why: string; files?: string[]; first?: string };
export type Extra = Record<string, unknown> & { fileCount?: number };

export type Level = { name: string; fit: string; canDo: string[]; tasks: string[]; skills: { s: string; l: number }[]; where: string[] };
export type Skill = { name: string; level: number; nec: 'yes' | 'partly' | 'no'; why: string; where: string };
export type Topic = {
  name: string; level: number; explain: string; mermaid?: string; res: { t: string; u: string; k: string }[];
  /** Added with the phased study plan; older guides may not have them. */
  phase?: number; hours?: number; why?: string; inRepo?: { p: string; r: string }[]; pitfalls?: string; check?: string;
  /** One plain sentence defining the concept. */
  what?: string;
};
export type ToolKind = 'Language' | 'Build' | 'Test' | 'CI' | 'Library' | 'Tool';
export type Tool = { name: string; kind: ToolKind; use?: string; doc?: string };
export type Area = { name: string; why: string; topics?: string[]; res?: { t: string; u: string; k?: string } };
export type AI = Partial<{
  difficulty: number; difficultyLabel: string; summary: string; levels: Level[]; skills: Skill[];
  arch: { overview: string; mermaid: string; modules: { p: string; r: string }[] };
  setup: { build: string; test: string; ci: string; first: string; hw: string; steps: string[] };
  scal: { score: number; verdict: string; reasons: string[] };
  topics: Topic[]; tools: Tool[]; areas: Area[]; issues: IssuePick[]; years: { y: number; t: string; b: string }[]; checklist: string[]; extras: { t: string; b: string }[];
}>;
export type Meta = { at: number; model?: string; demo?: boolean; saved?: boolean };
export type GuideData = { ctx: Ctx; ai: AI; meta?: Meta };

export type PartKey = 'core' | 'arch' | 'topics' | 'issues' | 'years';
export type StepKey = 'gh' | 'hist' | PartKey;
export type StepState = { state: '' | 'doing' | 'done' | 'err'; note?: string };
export type PartState = Partial<Record<PartKey, 'wait' | 'doing' | 'done' | 'err'>>;
