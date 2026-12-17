import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";

const scoreSchema = z.number().int().min(0).max(100);

export const interviewReportSchema = z.object({
  overallScore: scoreSchema,
  scoreRationale: z.string().min(1),
  technicalScore: scoreSchema.nullable(),
  problemSolvingScore: scoreSchema,
  evidenceScore: scoreSchema,
  roleFitScore: scoreSchema,
  communicationScore: scoreSchema,
  confidenceScore: scoreSchema,
  answerReviews: z
    .array(
      z.object({
        question: z.string().min(1),
        answerSummary: z.string().min(1),
        score: scoreSchema,
        evidence: z.string().min(1),
        improvement: z.string().min(1),
      })
    )
    .min(1),
  strengths: z.array(z.string()).min(1),
  areasForImprovement: z.array(z.string()).min(1),
  detailedFeedback: z.string().min(1),
  recommendations: z.array(z.string()).min(1),
  interviewHighlights: z.array(z.string()),
  nextSteps: z.string().min(1),
});

const generatedInterviewReportSchema = interviewReportSchema.omit({
  overallScore: true,
});

export type InterviewReport = z.infer<typeof interviewReportSchema>;

export const interviewReportInputSchema = z.object({
  config: z.object({
    role: z.string().min(1),
    type: z.string().min(1),
    level: z.string().min(1),
  }),
  messages: z.array(
    z.object({
      role: z.string(),
      content: z.string(),
    })
  ),
  duration: z.number().optional(),
});

export type InterviewReportInput = z.infer<typeof interviewReportInputSchema>;

export async function generateInterviewReport(
  interviewData: InterviewReportInput
): Promise<InterviewReport> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_GENERATIVE_AI_API_KEY is not configured.");
  }

  const transcript = interviewData.messages
    .map((message) => `${message.role.toUpperCase()}: ${message.content}`)
    .join("\n");

  const candidateAnswers = interviewData.messages.filter(
    (message) => message.role === "user" && message.content.trim()
  );
  if (!transcript.trim() || candidateAnswers.length === 0) {
    throw new Error(
      "No candidate answers were captured; a report cannot be generated."
    );
  }

  const model = new GoogleGenerativeAI(apiKey).getGenerativeModel({
    model: "gemini-3.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.2,
      maxOutputTokens: 4096,
    },
  });

  const prompt = `You are a rigorous, evidence-led interview assessor. Analyze the candidate's actual answers for the specified role and seniority. Do not be lenient and do not award easy marks.

SCORING RULES
- Score each competency from 0 to 100 using only evidence in the transcript. Do not infer skill from confidence, friendliness, fluency, length, participation, or claimed experience.
- 0-39: incorrect, irrelevant, or largely unanswered. 40-59: major gaps; only fragments are correct. 60-69: partially correct/basic, with important omissions. 70-79: competent but with clear gaps or limited depth. 80-89: strong, accurate, specific answers with only minor gaps. 90-94: exceptional depth, precision, and judgment. 95-100: near-perfect and rare; require consistently outstanding evidence.
- A completed interview is not evidence of competence. Do not default to 70, 75, or any other passing score. Missing or unsupported evidence must reduce the relevant score.
- Penalize incorrect claims, vague generalities, unstructured answers, failure to answer the question, missing reasoning, missing trade-offs, and behavioral answers without the candidate's actions and measurable outcome.
- Compare answers with the stated role and seniority. Score technical accuracy and problem solving more heavily than presentation. Calculate overallScore as the rounded weighted average: technicalScore 30%, problemSolvingScore 20%, evidenceScore 15%, communicationScore 15%, roleFitScore 10%, confidenceScore 10%. If technical competency was not tested, set technicalScore to null and renormalize the remaining weights proportionally.
- Review every substantive candidate answer. Pair each answer with the question that immediately preceded it. Quote or accurately paraphrase transcript evidence; never invent questions, answers, metrics, or accomplishments.
- For behavioral-only interviews, assess job-relevant reasoning in technicalScore only where the transcript provides evidence; explain when technical competency could not be adequately assessed.

Return only a JSON object with this exact shape:
{
  "scoreRationale": "explain which demonstrated evidence and competency scores most influenced the overall result",
  "technicalScore": integer 0-100 or null if not assessed,
  "problemSolvingScore": integer 0-100,
  "evidenceScore": integer 0-100,
  "roleFitScore": integer 0-100,
  "communicationScore": integer 0-100,
  "confidenceScore": integer 0-100,
  "answerReviews": [
    {
      "question": "the interviewer question",
      "answerSummary": "brief summary of the candidate's answer",
      "score": integer 0-100,
      "evidence": "specific evidence from the answer that supports this score",
      "improvement": "what was missing or how to make this answer stronger"
    }
  ],
  "strengths": ["specific, evidenced strengths"],
  "areasForImprovement": ["specific, evidenced gaps"],
  "detailedFeedback": "balanced but candid overall analysis",
  "recommendations": ["specific, actionable practice steps"],
  "interviewHighlights": ["notable moments, with evidence"],
  "nextSteps": "the highest-priority preparation plan"
}

INTERVIEW
Role: ${interviewData.config.role}
Type: ${interviewData.config.type}
Level: ${interviewData.config.level}
Duration: ${Math.round((interviewData.duration ?? 0) / 60_000)} minutes

TRANSCRIPT
${transcript}`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  let parsedReport: unknown;

  try {
    parsedReport = JSON.parse(responseText);
  } catch {
    throw new Error("The AI returned an invalid report format.");
  }

  const report = generatedInterviewReportSchema.parse(parsedReport);
  const weightedDimensions: Array<[number | null, number]> = [
    [report.technicalScore, 0.3],
    [report.problemSolvingScore, 0.2],
    [report.evidenceScore, 0.15],
    [report.communicationScore, 0.15],
    [report.roleFitScore, 0.1],
    [report.confidenceScore, 0.1],
  ];
  const assessedDimensions = weightedDimensions.filter(
    ([score]) => score !== null
  );
  const totalWeight = assessedDimensions.reduce(
    (total, [, weight]) => total + weight,
    0
  );
  const weightedScore = Math.round(
    assessedDimensions.reduce(
      (total, [score, weight]) => total + (score ?? 0) * weight,
      0
    ) / totalWeight
  );

  return { ...report, overallScore: weightedScore };
}
