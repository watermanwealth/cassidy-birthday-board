import { NextResponse } from "next/server"
import { getSquares } from "@/lib/store"

export async function GET() {
  const squares = await getSquares()
  return NextResponse.json(squares)
}
