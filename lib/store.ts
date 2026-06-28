import { Redis } from '@upstash/redis'

export interface Square {
  id: number
  emoji: string
  prediction: string
  claimedBy: string | null
  hit: boolean | null
  photo: string | null
}

const INITIAL_SQUARES: Omit<Square, 'claimedBy' | 'hit' | 'photo'>[] = [
  { id: 1,  emoji: "🍹", prediction: "Orders the giant margarita" },
  { id: 2,  emoji: "😬", prediction: "Doesn't finish the giant margarita" },
  { id: 3,  emoji: "🐔", prediction: "Chickens out of the Clermont Lounge" },
  { id: 4,  emoji: "🎭", prediction: "Actually walks into the Clermont Lounge" },
  { id: 5,  emoji: "☀️", prediction: "Spends more time at the hotel pool than anywhere else" },
  { id: 6,  emoji: "🎆", prediction: "Watches 4th of July fireworks from Buckhead" },
  { id: 7,  emoji: "😭", prediction: "Happy tears at some point during the week" },
  { id: 8,  emoji: "🎂", prediction: "Gets serenaded Happy Birthday at a restaurant" },
  { id: 9,  emoji: "📸", prediction: "Mom takes more photos than Cassidy does" },
  { id: 10, emoji: "📱", prediction: "Posts literally everything to her story" },
  { id: 11, emoji: "🪪", prediction: "Gets carded and LOVES showing her real ID" },
  { id: 12, emoji: "😴", prediction: "Takes a surprise nap between activities" },
  { id: 13, emoji: "🤢", prediction: "Says \"I'm never drinking again\"" },
  { id: 14, emoji: "🫡", prediction: "Jonathan plays designated adult all week" },
  { id: 15, emoji: "🎈", prediction: "Jonathan gets birthday callbacks all week (April solidarity!)" },
  { id: 16, emoji: "🔑", prediction: "Loses her hotel key card at least once" },
  { id: 17, emoji: "🥂", prediction: "Takes her very first official birthday shot" },
  { id: 18, emoji: "🍸", prediction: "Orders a fancy cocktail, makes a face, finishes it anyway" },
  { id: 19, emoji: "🌅", prediction: "Gets a little too much sun at the pool" },
  { id: 20, emoji: "🎉", prediction: "Declares \"best birthday ever\" before the week is over" },
  { id: 21, emoji: "🌙", prediction: "Stays out past 2am at least one night" },
]

const KV_KEY = 'cassidy-squares-v1'

// In-memory fallback for local dev (no Redis configured)
let devStore: Square[] | null = null

function initSquares(): Square[] {
  return INITIAL_SQUARES.map(s => ({ ...s, claimedBy: null, hit: null, photo: null }))
}

function isRedisAvailable(): boolean {
  return !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)
}

function getRedis(): Redis {
  return Redis.fromEnv()
}

export async function getSquares(): Promise<Square[]> {
  if (!isRedisAvailable()) {
    if (!devStore) devStore = initSquares()
    return JSON.parse(JSON.stringify(devStore))
  }
  const squares = await getRedis().get<Square[]>(KV_KEY)
  if (!squares || squares.length === 0) {
    const initial = initSquares()
    await getRedis().set(KV_KEY, JSON.stringify(initial))
    return initial
  }
  return squares
}

async function saveSquares(squares: Square[]): Promise<void> {
  if (!isRedisAvailable()) {
    devStore = JSON.parse(JSON.stringify(squares))
    return
  }
  await getRedis().set(KV_KEY, JSON.stringify(squares))
}

export async function claimSquare(id: number, name: string): Promise<{ success: boolean; error?: string }> {
  const squares = await getSquares()
  const square = squares.find(s => s.id === id)
  if (!square) return { success: false, error: "Square not found" }
  if (square.claimedBy) return { success: false, error: "Already claimed by " + square.claimedBy }
  square.claimedBy = name
  await saveSquares(squares)
  return { success: true }
}

export async function markSquare(id: number, hit: boolean): Promise<{ success: boolean; error?: string }> {
  const squares = await getSquares()
  const square = squares.find(s => s.id === id)
  if (!square) return { success: false, error: "Square not found" }
  square.hit = hit
  if (!hit) square.photo = null
  await saveSquares(squares)
  return { success: true }
}

export async function setSquarePhoto(id: number, photo: string): Promise<{ success: boolean; error?: string }> {
  const squares = await getSquares()
  const square = squares.find(s => s.id === id)
  if (!square) return { success: false, error: "Square not found" }
  square.photo = photo
  await saveSquares(squares)
  return { success: true }
}

export async function resetAll(): Promise<void> {
  await saveSquares(initSquares())
}
