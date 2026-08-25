'use client';

import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleDot,
  Clock3,
  Copy,
  ExternalLink,
  FileText,
  Link2,
  ListChecks,
  LoaderCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { SmarketersLogo } from '@/components/smarketers-logo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import type { Campaign, PipelineStage, QuestionResult } from '@/lib/types';

const STORAGE_KEY = 'vqm:v1:last-campaign-id';

const stageLabels: Record<PipelineStage, string> = {
  queued: 'Queued',
  searching: 'Searching Quora',
  qualifying: 'Checking views',
  drafting: 'Writing answers',
  review_ready: 'Ready for review',
  complete: 'Complete',
  failed: 'Needs attention',
};

const workflow = [
  { label: 'Search Quora', icon: Search, threshold: 15 },
  { label: 'Qualify 5 questions', icon: ListChecks, threshold: 35 },
  { label: 'Create expert drafts', icon: Sparkles, threshold: 70 },
  { label: 'Operator review', icon: ShieldCheck, threshold: 100 },
];

function formatViews(views: number) {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(views);
}

function QuestionRow(props: { question: QuestionResult }) {
  const copyAnswer = async () => {
    await navigator.clipboard.writeText(props.question.answer);
    toast.success('Answer copied to clipboard');
  };

  return (
    <article className="grid gap-4 border-b border-[#EEF0F3] px-5 py-5 last:border-0 lg:grid-cols-[minmax(0,1fr)_110px_130px] lg:items-center">
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge variant="success">{formatViews(props.question.views)} views</Badge>
          <Badge variant="neutral">{props.question.wordCount} words</Badge>
        </div>
        <h3 className="truncate font-semibold text-[#111827]">{props.question.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm leading-6 text-[#6B7280]">{props.question.answer}</p>
      </div>
      <Badge variant={props.question.status === 'published' ? 'success' : 'default'} className="w-fit capitalize">
        {props.question.status}
      </Badge>
      <div className="flex items-center gap-2 lg:justify-end">
        <Button variant="outline" size="icon" aria-label="Copy generated answer" onClick={copyAnswer}>
          <Copy />
        </Button>
        <Button variant="outline" size="icon" aria-label="Open question on Quora" asChild>
          <a href={props.question.url} target="_blank" rel="noreferrer"><ExternalLink /></a>
        </Button>
      </div>
    </article>
  );
}

export function Dashboard() {
  const [keyword, setKeyword] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedId = window.localStorage.getItem(STORAGE_KEY);
    if (!savedId) return;
    void fetch(`/api/campaigns/${savedId}`).then(async (response) => {
      if (response.ok) setCampaign((await response.json()) as Campaign);
    });
  }, []);

  useEffect(() => {
    if (!campaign || ['complete', 'review_ready', 'failed'].includes(campaign.stage)) return;
    const timer = window.setInterval(() => {
      void fetch(`/api/campaigns/${campaign.id}`).then(async (response) => {
        if (!response.ok) return;
        const next = (await response.json()) as Campaign;
        setCampaign((current) => {
          const priorEventId = current?.events.at(-1)?.id ?? 0;
          for (const event of next.events.filter((item) => item.id > priorEventId)) {
            if (event.level === 'success') toast.success(event.message);
            else if (event.level === 'error') toast.error(event.message);
            else toast(event.message);
          }
          return next;
        });
      });
    }, 2500);
    return () => window.clearInterval(timer);
  }, [campaign?.id, campaign?.stage]);

  const startCampaign = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch('/api/campaigns', {
        method: 'POST',
        body: JSON.stringify({ keyword, targetUrl }),
        headers: { 'content-type': 'application/json' },
      });
      const payload = (await response.json()) as Campaign | { error?: string };
      if (!response.ok) {
        const message = 'error' in payload && payload.error ? payload.error : 'Campaign could not be started';
        throw new Error(message);
      }
      const nextCampaign = payload as Campaign;
      setCampaign(nextCampaign);
      window.localStorage.setItem(STORAGE_KEY, nextCampaign.id);
      toast.success('Campaign added to the pipeline');
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Campaign could not be started';
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const isActive = campaign && !['complete', 'review_ready', 'failed'].includes(campaign.stage);
  const statusLabel = campaign ? stageLabels[campaign.stage] : 'System ready';

  return (
    <div className="min-h-screen bg-white pb-16 text-[#111827]">
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 lg:px-8">
          <div className="flex items-center gap-4">
            <SmarketersLogo />
            <span className="hidden h-5 w-px bg-[#E5E7EB] sm:block" />
            <span className="hidden text-sm font-semibold text-[#4B5563] sm:block">vQM</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="success" className="gap-1.5"><span className="size-1.5 rounded-full bg-emerald-500" />Worker connected</Badge>
            <Button variant="ghost" size="sm" asChild><a href="#campaigns">Campaigns</a></Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-5 py-10 lg:px-8 lg:py-14">
        <section className="mx-auto max-w-5xl text-center">
          <Badge className="mb-5 gap-2 px-3 py-1.5"><Sparkles className="size-3.5" />Off-page visibility, orchestrated</Badge>
          <h1 className="mx-auto max-w-4xl text-balance text-4xl font-bold leading-[1.08] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
            Meet the Smarketers Family Off Page Suite. The only unified ecosystem your brand needs for scaled, off-page visibility and outreach automation.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-7 text-[#6B7280] sm:text-lg">
            Find high-intent Quora conversations, qualify real audience demand, and prepare credible expert answers from one controlled workspace.
          </p>

          <form onSubmit={startCampaign} className="mx-auto mt-9 grid max-w-4xl gap-2 rounded-2xl border border-[#DDE2EA] bg-white p-2 shadow-[0_18px_50px_rgba(15,23,42,0.10)] md:grid-cols-[1fr_1fr_auto]">
            <label className="relative">
              <span className="sr-only">Primary keyword</span>
              <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#9CA3AF]" />
              <Input required minLength={2} value={keyword} onChange={(event) => setKeyword(event.target.value)} className="h-14 border-0 pl-11 shadow-none focus:ring-0" placeholder="Primary keyword" />
            </label>
            <label className="relative border-t border-[#EEF0F3] md:border-l md:border-t-0">
              <span className="sr-only">Target link</span>
              <Link2 className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#9CA3AF]" />
              <Input required type="url" value={targetUrl} onChange={(event) => setTargetUrl(event.target.value)} className="h-14 border-0 pl-11 shadow-none focus:ring-0" placeholder="https://yourbrand.com/resource" />
            </label>
            <Button type="submit" size="lg" disabled={submitting} className="h-14 rounded-xl md:min-w-40">
              {submitting ? <LoaderCircle className="animate-spin" /> : null} Get Started <ArrowUpRight />
            </Button>
          </form>
          {error ? <p className="mt-3 text-sm font-medium text-red-600" role="alert">{error}</p> : null}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-[#6B7280]">
            <span className="flex items-center gap-1.5"><Check className="size-3.5 text-emerald-600" />SQLite queue</span>
            <span className="flex items-center gap-1.5"><Check className="size-3.5 text-emerald-600" />Local browser session</span>
            <span className="flex items-center gap-1.5"><Check className="size-3.5 text-emerald-600" />Human approval before publishing</span>
          </div>
        </section>

        <section className="mt-14 grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.7fr)]" id="campaigns">
          <div className="space-y-5">
            <Card>
              <CardHeader>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#9CA3AF]">Live pipeline</p>
                  <h2 className="mt-1 text-lg font-bold">{campaign?.keyword ?? 'Your next campaign'}</h2>
                </div>
                <Badge variant={campaign?.stage === 'failed' ? 'warning' : isActive ? 'default' : 'success'} className="gap-1.5">
                  {isActive ? <LoaderCircle className="size-3 animate-spin" /> : <CircleDot className="size-3" />}{statusLabel}
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="mb-7 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#6B7280]">Workflow completion</p>
                    <p className="mt-1 text-3xl font-bold tracking-[-0.04em]">{campaign?.progress ?? 0}%</p>
                  </div>
                  <p className="text-right text-xs leading-5 text-[#9CA3AF]">{campaign ? `Campaign ${campaign.id.slice(0, 8)}` : 'Waiting for a keyword'}</p>
                </div>
                <Progress value={campaign?.progress ?? 0} />
                <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {workflow.map((step) => {
                    const complete = (campaign?.progress ?? 0) >= step.threshold;
                    const Icon = step.icon;
                    return (
                      <div key={step.label} className="flex items-center gap-3 rounded-xl bg-[#F8F9FB] p-3">
                        <span className={`grid size-9 place-items-center rounded-lg ${complete ? 'bg-emerald-50 text-emerald-600' : 'bg-white text-[#9CA3AF]'}`}>{complete ? <Check className="size-4" /> : <Icon className="size-4" />}</span>
                        <span className="text-xs font-semibold leading-4">{step.label}</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#9CA3AF]">Qualified opportunities</p>
                  <h2 className="mt-1 text-lg font-bold">Answer drafts</h2>
                </div>
                <Badge variant="neutral">{campaign?.questions.length ?? 0} / 5</Badge>
              </CardHeader>
              {campaign?.questions.length ? campaign.questions.map((question) => <QuestionRow key={question.id} question={question} />) : (
                <div className="grid min-h-52 place-items-center px-5 py-10 text-center">
                  <div>
                    <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-blue-50 text-[#1268E8]"><FileText /></span>
                    <h3 className="mt-4 font-semibold">Drafts will appear here</h3>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#6B7280]">Start a campaign to collect questions with at least 1,000 views and generate 300–500 word answers.</p>
                  </div>
                </div>
              )}
            </Card>
          </div>

          <aside className="space-y-5">
            <Card>
              <CardHeader><h2 className="text-base font-bold">Campaign signal</h2><Clock3 className="size-4 text-[#9CA3AF]" /></CardHeader>
              <CardContent className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F8F9FB] p-4"><p className="text-2xl font-bold">{campaign?.questions.length ?? 0}</p><p className="mt-1 text-xs text-[#6B7280]">Qualified questions</p></div>
                <div className="rounded-xl bg-[#F8F9FB] p-4"><p className="text-2xl font-bold">{campaign?.questions.reduce((sum, item) => sum + item.views, 0).toLocaleString() ?? '0'}</p><p className="mt-1 text-xs text-[#6B7280]">Combined views</p></div>
                <div className="rounded-xl bg-[#F8F9FB] p-4"><p className="text-2xl font-bold">{campaign?.questions.filter((item) => item.status === 'published').length ?? 0}</p><p className="mt-1 text-xs text-[#6B7280]">Published</p></div>
                <div className="rounded-xl bg-[#F8F9FB] p-4"><p className="text-2xl font-bold">2–3</p><p className="mt-1 text-xs text-[#6B7280]">Proof points / draft</p></div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><h2 className="text-base font-bold">Activity</h2><Badge variant="neutral">Live</Badge></CardHeader>
              <CardContent className="space-y-5">
                {(campaign?.events ?? []).slice(-6).reverse().map((event) => (
                  <div className="flex gap-3" key={event.id}>
                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${event.level === 'success' ? 'bg-emerald-500' : event.level === 'error' ? 'bg-red-500' : 'bg-blue-500'}`} />
                    <div><p className="text-sm font-medium leading-5">{event.message}</p><p className="mt-1 text-xs text-[#9CA3AF]">{new Date(event.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p></div>
                  </div>
                ))}
                {campaign?.events.length ? null : <p className="py-5 text-center text-sm text-[#9CA3AF]">Pipeline events will stream here.</p>}
              </CardContent>
            </Card>

            <Card className="overflow-hidden border-blue-100 bg-[#F7FAFF]">
              <CardContent>
                <span className="grid size-10 place-items-center rounded-xl bg-white text-[#1268E8] shadow-sm"><Users /></span>
                <h2 className="mt-4 font-bold">Account-safe engagement</h2>
                <p className="mt-2 text-sm leading-6 text-[#6B7280]">vQM prepares relevant Spaces and answers for operator review. Follows, upvotes, and publishing stay under your control.</p>
                <Button variant="ghost" size="sm" className="mt-3 px-0 text-[#1268E8]">View operating policy <ChevronRight /></Button>
              </CardContent>
            </Card>
          </aside>
        </section>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 overflow-hidden border-t border-[#E5E7EB] bg-white py-3">
        <div className="trust-marquee flex w-max items-center gap-10 whitespace-nowrap px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
          {[0, 1].map((group) => (
            <div className="flex items-center gap-10" key={group} aria-hidden={group === 1}>
              <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-emerald-500" />All systems operational</span>
              <span>Next.js App Router</span><span>Playwright Python</span><span>SQLite queue</span><span>shadcn/ui</span><span>Local-first automation</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
