"use client";

import {
  ArrowLeft,
  Check,
  ChevronRight,
  CircleAlert,
  Lightbulb,
  MessageSquareText,
  Target,
  TrendingUp,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

interface AnswerReview {
  question: string;
  answerSummary: string;
  score: number;
  evidence: string;
  improvement: string;
}

interface InterviewReport {
  overallScore: number;
  scoreRationale: string;
  technicalScore: number | null;
  problemSolvingScore: number;
  evidenceScore: number;
  roleFitScore: number;
  communicationScore: number;
  confidenceScore: number;
  answerReviews: AnswerReview[];
  strengths: string[];
  areasForImprovement: string[];
  detailedFeedback: string;
  recommendations: string[];
  interviewHighlights: string[];
  nextSteps: string;
}

interface InterviewRecord {
  id: string;
  config: {
    role: string;
    type: string;
  };
  createdAt: string | null;
  status?: string;
  reportError?: string | null;
  report?: InterviewReport;
}

interface InterviewResponse {
  interview?: InterviewRecord;
  interviewId?: string;
  error?: string;
  details?: string;
}

function getScoreLabel(score: number) {
  if (score < 40) return "Major gaps";
  if (score < 60) return "Below expectations";
  if (score < 70) return "Developing";
  if (score < 80) return "Competent";
  if (score < 90) return "Strong";
  if (score < 95) return "Exceptional";
  return "Outstanding · rare";
}

function ScoreMetric({
  label,
  score,
  description,
}: {
  label: string;
  score: number | null;
  description: string;
}) {
  const barColor =
    score !== null && score >= 80
      ? "bg-emerald-500"
      : score !== null && score >= 70
      ? "bg-amber-500"
      : "bg-rose-500";

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-800">{label}</h3>
        <span className="shrink-0 text-lg font-bold tabular-nums text-slate-950">
          {score === null ? (
            <span className="text-sm font-semibold text-slate-500">
              Not assessed
            </span>
          ) : (
            <>
              {score}
              <span className="text-xs font-medium text-slate-500">/100</span>
            </>
          )}
        </span>
      </div>
      {score !== null && (
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
          role="meter"
          aria-label={`${label} score`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={score}
        >
          <div
            className={`h-full rounded-full transition-all ${barColor}`}
            style={{ width: `${score}%` }}
          />
        </div>
      )}
      <p className="mt-3 text-sm leading-5 text-slate-600">{description}</p>
    </article>
  );
}

export default function InterviewReportPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const interviewId = params.id;
  const [interview, setInterview] = useState<InterviewRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadInterview = useCallback(async () => {
    const response = await fetch(
      `/api/interviews/${encodeURIComponent(interviewId)}`
    );
    const data: InterviewResponse = await response.json();

    if (!response.ok || !data.interview) {
      throw new Error(data.details || data.error || "Failed to load interview.");
    }

    setInterview(data.interview);
  }, [interviewId]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        await loadInterview();
      } catch (loadError) {
        const message =
          loadError instanceof Error ? loadError.message : "Unknown error";
        if (active) setError(message);
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [loadInterview]);

  const retryReport = async () => {
    setGenerating(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/interviews/${encodeURIComponent(interviewId)}`,
        { method: "POST" }
      );
      const data: InterviewResponse = await response.json();
      if (!response.ok) {
        throw new Error(
          data.details || data.error || "Report generation failed."
        );
      }

      await loadInterview();
    } catch (retryError) {
      const message =
        retryError instanceof Error ? retryError.message : "Unknown error";
      setError(message);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center text-slate-600">
        Loading your interview analysis…
      </div>
    );
  }

  if (!interview) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p role="alert" className="text-slate-700">
          {error || "Interview not found."}
        </p>
        <button
          onClick={() => router.push("/interviews")}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
        >
          <ArrowLeft size={16} />
          Back to interviews
        </button>
      </div>
    );
  }

  const report = interview.report;
  const createdDate = interview.createdAt
    ? new Date(interview.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <button
        onClick={() => router.push("/interviews")}
        className="mb-6 inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-slate-600 transition hover:text-indigo-700"
      >
        <ArrowLeft size={17} />
        All interviews
      </button>

      <header className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
          Interview analysis
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          {interview.config.role}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span className="rounded-full bg-indigo-50 px-3 py-1 font-medium capitalize text-indigo-800">
            {interview.config.type} interview
          </span>
          {createdDate && <span>{createdDate}</span>}
        </div>
      </header>

      {error && (
        <p role="alert" className="mb-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </p>
      )}

      {!report ? (
        <section className="rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <CircleAlert className="mt-1 shrink-0 text-amber-700" size={22} />
            <div>
              <h2 className="text-xl font-bold text-slate-950">
                Analysis not available yet
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-700">
                {interview.reportError ||
                  (interview.status === "generating_report"
                    ? "Your interview is saved and its report is being generated."
                    : "Your interview is saved. You can retry report generation.")}
              </p>
              <button
                onClick={retryReport}
                disabled={generating}
                className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {generating ? "Generating analysis…" : "Retry report generation"}
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="space-y-8">
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-6 text-white shadow-xl sm:p-9">
            <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />
            <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-indigo-100">
                  <Target size={14} />
                  Evidence-based assessment
                </div>
                <h2 className="mt-5 text-2xl font-bold text-white sm:text-3xl">
                  Overall performance
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
                  {report.scoreRationale}
                </p>
                <p className="mt-5 text-sm font-semibold text-indigo-200">
                  {getScoreLabel(report.overallScore)}
                </p>
              </div>

              <div className="flex items-center gap-5 md:flex-col md:gap-3">
                <div
                  aria-label={`Overall score: ${report.overallScore} out of 100`}
                  className="grid h-32 w-32 shrink-0 place-items-center rounded-full p-2"
                  style={{
                    background: `conic-gradient(#a78bfa 0deg ${report.overallScore * 3.6}deg, rgba(255,255,255,0.16) ${report.overallScore * 3.6}deg 360deg)`,
                  }}
                >
                  <div className="grid h-full w-full place-items-center rounded-full bg-slate-950">
                    <div className="text-center">
                      <div className="text-4xl font-bold tabular-nums text-white">
                        {report.overallScore}
                      </div>
                      <div className="text-xs font-medium text-slate-400">
                        out of 100
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-slate-300 md:text-center">
                  Overall score
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="competencies-heading">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <h2
                  id="competencies-heading"
                  className="text-xl font-bold text-slate-950"
                >
                  Competency breakdown
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Scores reflect demonstrated evidence, not participation.
                </p>
              </div>
              <TrendingUp className="hidden text-indigo-600 sm:block" size={22} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <ScoreMetric
                label="Technical knowledge"
                score={report.technicalScore}
                description="Accuracy and role-relevant technical understanding; marked not assessed if not tested."
              />
              <ScoreMetric
                label="Problem solving"
                score={report.problemSolvingScore}
                description="Reasoning, structure, trade-offs, and validation."
              />
              <ScoreMetric
                label="Evidence and depth"
                score={report.evidenceScore}
                description="Specific examples, ownership, and measurable outcomes."
              />
              <ScoreMetric
                label="Role fit"
                score={report.roleFitScore}
                description="Relevance of the demonstrated skills to this role."
              />
              <ScoreMetric
                label="Communication"
                score={report.communicationScore}
                description="Clarity, relevance, and organization of answers."
              />
              <ScoreMetric
                label="Confidence"
                score={report.confidenceScore}
                description="Composure and directness, without rewarding confidence alone."
              />
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-3">
              <MessageSquareText className="text-indigo-600" size={21} />
              <h2 className="text-xl font-bold text-slate-950">
                Overall assessment
              </h2>
            </div>
            <p className="mt-4 whitespace-pre-line text-[15px] leading-7 text-slate-700">
              {report.detailedFeedback}
            </p>
          </section>

          <section aria-labelledby="answers-heading">
            <div className="mb-4">
              <h2
                id="answers-heading"
                className="text-xl font-bold text-slate-950"
              >
                Answer-by-answer review
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                See what worked, what was missing, and how to improve each response.
              </p>
            </div>
            <div className="space-y-4">
              {report.answerReviews.map((answer, index) => (
                <article
                  key={`${index}-${answer.question}`}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                        Question {index + 1}
                      </p>
                      <h3 className="mt-1 text-base font-semibold leading-6 text-slate-950">
                        {answer.question}
                      </h3>
                    </div>
                    <span
                      className={`inline-flex w-fit shrink-0 items-center rounded-full px-3 py-1 text-sm font-bold ${
                        answer.score >= 80
                          ? "bg-emerald-50 text-emerald-800"
                          : answer.score >= 70
                          ? "bg-amber-50 text-amber-800"
                          : "bg-rose-50 text-rose-800"
                      }`}
                    >
                      {answer.score}/100
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-slate-600">
                    <span className="font-semibold text-slate-800">
                      Your answer:{" "}
                    </span>
                    {answer.answerSummary}
                  </p>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                        Evidence considered
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-700">
                        {answer.evidence}
                      </p>
                    </div>
                    <div className="rounded-xl bg-amber-50 p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                        To improve
                      </p>
                      <p className="mt-2 text-sm leading-6 text-slate-700">
                        {answer.improvement}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="grid gap-5 md:grid-cols-2">
            <article className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
                  <Check size={18} />
                </span>
                <h2 className="text-lg font-bold text-slate-950">
                  Demonstrated strengths
                </h2>
              </div>
              <ul className="mt-5 list-none space-y-3">
                {report.strengths.map((strength, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 text-sm leading-6 text-slate-700"
                  >
                    <Check
                      className="mt-1 shrink-0 text-emerald-700"
                      size={15}
                    />
                    <span>{strength}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-2xl border border-rose-200 bg-rose-50/50 p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-100 text-rose-700">
                  <CircleAlert size={18} />
                </span>
                <h2 className="text-lg font-bold text-slate-950">
                  Priority gaps
                </h2>
              </div>
              <ul className="mt-5 list-none space-y-3">
                {report.areasForImprovement.map((area, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 text-sm leading-6 text-slate-700"
                  >
                    <ChevronRight
                      className="mt-1 shrink-0 text-rose-700"
                      size={15}
                    />
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </article>
          </section>

          <section className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <Lightbulb className="text-indigo-700" size={21} />
              <h2 className="text-xl font-bold text-slate-950">
                Recommended practice
              </h2>
            </div>
            <ol className="mt-5 space-y-3">
              {report.recommendations.map((recommendation, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 text-sm leading-6 text-slate-700"
                >
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-800">
                    {index + 1}
                  </span>
                  <span className="pt-0.5">{recommendation}</span>
                </li>
              ))}
            </ol>
          </section>

          {report.interviewHighlights.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-950">
                Notable moments
              </h2>
              <ul className="mt-4 list-none space-y-2">
                {report.interviewHighlights.map((highlight, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 text-sm leading-6 text-slate-700"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-2xl bg-slate-950 p-6 text-white sm:p-8">
            <div className="flex items-center gap-3">
              <Target className="text-violet-300" size={21} />
              <h2 className="text-xl font-bold text-white">
                Your next preparation plan
              </h2>
            </div>
            <p className="mt-4 text-sm leading-7 text-slate-300">
              {report.nextSteps}
            </p>
          </section>

          <details className="rounded-2xl border border-slate-200 bg-white p-5">
            <summary className="cursor-pointer text-sm font-semibold text-slate-700">
              How these scores are calculated
            </summary>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Overall score weights technical knowledge (30%), problem solving
              (20%), evidence and depth (15%), communication (15%), role fit
              (10%), and confidence (10%). Scores are based on transcript
              evidence. Completing the interview, speaking confidently, or
              using jargon does not earn points by itself. If technical
              competency was not tested, its weight is excluded and the other
              categories are proportionally renormalized.
            </p>
          </details>
        </div>
      )}
    </main>
  );
}
