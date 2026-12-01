import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const filename = searchParams.get("filename");

    if (!filename || !req.body) {
      return NextResponse.json(
        { success: false, error: "Missing filename or file body" },
        { status: 400 }
      );
    }

    const blob = await put(`banners/${filename}`, req.body, {
      access: "public",
    });

    return NextResponse.json({ success: true, url: blob.url });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Upload failed" },
      { status: 500 }
    );
  }
}
