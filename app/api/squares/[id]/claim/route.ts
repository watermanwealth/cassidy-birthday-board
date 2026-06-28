import { NextResponse } from "next/server"
import { claimSquare } from "@/lib/store"

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const { name } = await request.json()
  if (!name?.trim()) {
    return NextResponse.json({ error: "Name required" }, { status: 400 })
  }
  const result = await claimSquare(Number(id), name.trim())
  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 409 })
  }
  return NextResponse.json({ success: true })
}
