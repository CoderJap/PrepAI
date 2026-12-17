import { NextRequest, NextResponse } from "next/server";
import { db } from "@/firebase/admin";
import {
  generateInterviewReport,
  interviewReportSchema,
  interviewReportInputSchema,
} from "@/lib/report-generator";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function serializeDate(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params;
    const snapshot = await db.collection("interviews").doc(id).get();

    if (!snapshot.exists) {
      return NextResponse.json(
        { error: "Interview not found" },
        { status: 404 }
      );
    }

    const interview = snapshot.data();
    const report = interviewReportSchema.safeParse(interview?.report);
    return NextResponse.json({
      interview: {
        ...interview,
        id: snapshot.id,
        createdAt: serializeDate(interview?.createdAt),
        report: report.success ? report.data : null,
        status: report.success ? interview?.status : "report_failed",
        reportError: report.success
          ? interview?.reportError
          : "The saved report was incomplete and needs to be regenerated.",
      },
    });
  } catch (error) {
    console.error("Failed to fetch interview report:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch interview report",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function POST(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const interviewRef = db.collection("interviews").doc(id);

  try {
    const snapshot = await interviewRef.get();
    if (!snapshot.exists) {
      return NextResponse.json(
        { error: "Interview not found" },
        { status: 404 }
      );
    }

    const interview = snapshot.data();
    const input = interviewReportInputSchema.safeParse({
      config: interview?.config,
      messages: interview?.messages,
      duration: interview?.duration,
    });

    if (!input.success) {
      return NextResponse.json(
        { error: "The saved interview data is incomplete for report generation." },
        { status: 422 }
      );
    }

    if (interviewReportSchema.safeParse(interview?.report).success) {
      return NextResponse.json({ success: true, interviewId: id });
    }

    await interviewRef.update({ status: "generating_report", reportError: null });
    const report = await generateInterviewReport(input.data);
    await interviewRef.update({
      report,
      reportError: null,
      reportGeneratedAt: new Date(),
      status: "completed",
    });

    return NextResponse.json({ success: true, interviewId: id });
  } catch (error) {
    console.error("Failed to retry interview report generation:", error);
    const details =
      error instanceof Error ? error.message : "Unknown error";

    try {
      await interviewRef.update({
        reportError: details,
        status: "report_failed",
      });
    } catch (updateError) {
      console.error("Failed to update interview report status:", updateError);
    }

    return NextResponse.json(
      {
        success: false,
        interviewId: id,
        error: "Report generation failed.",
        details,
      },
      { status: 502 }
    );
  }
}
