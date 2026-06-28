import { NextResponse } from "next/server"
import { setSquarePhoto } from "@/lib/store"

const ADMIN_PIN = "cassidy21"

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const { photo, pin } = await request.json()

  if (pin !== ADMIN_PIN) {
    return NextResponse.json({ error: "Wrong PIN" }, { status: 403 })
  }
  if (!photo) {
    return NextResponse.json({ error: "No photo provided" }, { status: 400 })
  }

  const result = await setSquarePhoto(Number(id), photo)
  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 404 })
  }
  return NextResponse.json({ success: true })
}
