// app/api/interviews/save/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/firebase/admin";
import { generateInterviewReport } from "@/lib/report-generator";
import { z } from "zod";

const interviewDataSchema = z.object({
  userId: z.string().min(1),
  userName: z.string().optional(),
  config: z.object({
    role: z.string().min(1),
    type: z.enum(["technical", "behavioral", "mixed"]),
    level: z.enum(["entry", "mid", "senior"]),
    techStack: z.array(z.string()).default([]),
    duration: z.number().positive(),
  }),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "system", "assistant"]),
        content: z.string(),
        timestamp: z.number().optional(),
      })
    )
    .default([]),
  startTime: z.number().optional(),
  endTime: z.number().optional(),
  duration: z.number().nonnegative().optional(),
});

export async function POST(req: NextRequest) {
  let interviewId: string | undefined;

  try {
    const parsedRequest = interviewDataSchema.safeParse(await req.json());
    if (!parsedRequest.success) {
      return NextResponse.json(
        { error: "Invalid interview data", details: parsedRequest.error.flatten() },
        { status: 400 }
      );
    }

    const interviewData = parsedRequest.data;
    const startTime = interviewData.startTime ?? Date.now();
    const endTime = interviewData.endTime ?? Date.now();
    const interviewDoc = {
      userId: interviewData.userId,
      userName: interviewData.userName,
      config: interviewData.config,
      messages: interviewData.messages,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      duration: interviewData.duration ?? endTime - startTime,
      createdAt: new Date(),
      status: "generating_report",
    };

    const interviewRef = await db.collection("interviews").add(interviewDoc);
    interviewId = interviewRef.id;

    try {
      const report = await generateInterviewReport(interviewData);
      await interviewRef.update({
        report,
        reportError: null,
        reportGeneratedAt: new Date(),
        status: "completed",
      });

      return NextResponse.json({
        success: true,
        interviewId,
      });
    } catch (reportError) {
      console.error("Failed to generate report:", reportError);
      const details =
        reportError instanceof Error ? reportError.message : "Unknown error";

      await interviewRef.update({
        reportError: details,
        status: "report_failed",
      });

      return NextResponse.json(
        {
          success: false,
          interviewId,
          error: "Interview saved, but report generation failed.",
          details,
        },
        { status: 502 }
      );
    }
  } catch (error) {
    console.error("Failed to save interview:", error);
    return NextResponse.json(
      {
        error: "Failed to save interview",
        details: error instanceof Error ? error.message : "Unknown error",
        interviewId,
      },
      { status: 500 }
    );
  }
}
