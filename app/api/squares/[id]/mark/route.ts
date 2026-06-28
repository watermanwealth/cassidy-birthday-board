import { NextResponse } from "next/server"
import { markSquare, resetAll } from "@/lib/store"

const ADMIN_PIN = "cassidy21"

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const { hit, pin, reset } = await request.json()

  if (pin !== ADMIN_PIN) {
    return NextResponse.json({ error: "Wrong PIN" }, { status: 403 })
  }

  if (reset) {
    await resetAll()
    return NextResponse.json({ success: true, reset: true })
  }

  const result = await markSquare(Number(id), hit)
  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 404 })
  }
  return NextResponse.json({ success: true })
}
