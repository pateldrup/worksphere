import { NextResponse } from "next/server";
import connectDB from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();
    return NextResponse.json({ success: true, db: "connected" }, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, db: "disconnected", message: "Database connection failed" },
      { status: 500 }
    );
  }
}
