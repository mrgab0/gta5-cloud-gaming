import { NextRequest, NextResponse } from "next/server";
import { writeFile, readFile } from "fs/promises";
import path from "path";

const PRICES_FILE = path.join(process.cwd(), "src", "data", "game-prices.json");

export async function GET() {
  try {
    const raw = await readFile(PRICES_FILE, "utf-8");
    const prices = JSON.parse(raw);
    return NextResponse.json({ success: true, prices });
  } catch {
    return NextResponse.json({ success: true, prices: {} });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { slug, hourly_rate_usd } = await req.json();
    if (!slug || typeof hourly_rate_usd !== "number") {
      return NextResponse.json({ success: false, error: "slug y hourly_rate_usd requeridos" }, { status: 400 });
    }

    let prices: Record<string, number> = {};
    try {
      const raw = await readFile(PRICES_FILE, "utf-8");
      prices = JSON.parse(raw);
    } catch {
      prices = {};
    }

    prices[slug] = hourly_rate_usd;
    await writeFile(PRICES_FILE, JSON.stringify(prices, null, 2));

    return NextResponse.json({ success: true, prices });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message }, { status: 500 });
  }
}
