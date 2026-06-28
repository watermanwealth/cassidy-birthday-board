"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckCircle, XCircle, Trophy, Lock, RefreshCw, Star, Camera, X, Upload } from "lucide-react"
import { cn } from "@/lib/utils"

interface Square {
  id: number
  emoji: string
  prediction: string
  claimedBy: string | null
  hit: boolean | null
  photo: string | null
}

interface LeaderEntry {
  name: string
  hits: number
  total: number
  squares: Square[]
}

export default function BirthdayBoard() {
  const [squares, setSquares] = useState<Square[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Square | null>(null)
  const [claimName, setClaimName] = useState("")
  const [claimError, setClaimError] = useState("")
  const [claimSuccess, setClaimSuccess] = useState(false)
  const [adminOpen, setAdminOpen] = useState(false)
  const [adminPin, setAdminPin] = useState("")
  const [adminUnlocked, setAdminUnlocked] = useState(false)
  const [adminError, setAdminError] = useState("")
  const [resetConfirm, setResetConfirm] = useState(false)
  const [pulse, setPulse] = useState<number | null>(null)
  const [lightboxPhoto, setLightboxPhoto] = useState<Square | null>(null)
  const [uploadingId, setUploadingId] = useState<number | null>(null)
  const [uploadSuccess, setUploadSuccess] = useState<number | null>(null)
  const fileRefs = useRef<Record<number, HTMLInputElement | null>>({})

  const fetchSquares = useCallback(async () => {
    const res = await fetch("/api/squares")
    const data = await res.json()
    setSquares(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchSquares()
    const interval = setInterval(fetchSquares, 10000)
    return () => clearInterval(interval)
  }, [fetchSquares])

  async function handleClaim() {
    if (!claimName.trim() || !selected) return
    setClaimError("")
    const res = await fetch(`/api/squares/${selected.id}/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: claimName.trim() }),
    })
    if (res.ok) {
      setClaimSuccess(true)
      setPulse(selected.id)
      await fetchSquares()
      setTimeout(() => { setSelected(null); setClaimName(""); setClaimSuccess(false); setPulse(null) }, 2200)
    } else {
      const data = await res.json()
      setClaimError(data.error || "Something went wrong")
    }
  }

  async function handleMark(id: number, hit: boolean) {
    await fetch(`/api/squares/${id}/mark`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hit, pin: adminPin }),
    })
    await fetchSquares()
  }

  async function handlePhotoUpload(squareId: number, file: File) {
    setUploadingId(squareId)
    const reader = new FileReader()
    reader.onload = async (e) => {
      const base64 = e.target?.result as string
      const res = await fetch(`/api/squares/${squareId}/photo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photo: base64, pin: adminPin }),
      })
      setUploadingId(null)
      if (res.ok) {
        setUploadSuccess(squareId)
        await fetchSquares()
        setTimeout(() => setUploadSuccess(null), 2000)
      }
    }
    reader.readAsDataURL(file)
  }

  async function handleReset() {
    await fetch(`/api/squares/0/mark`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reset: true, pin: adminPin }),
    })
    setResetConfirm(false)
    await fetchSquares()
  }

  function tryUnlock() {
    if (adminPin === "cassidy21") { setAdminUnlocked(true); setAdminError("") }
    else setAdminError("Wrong PIN. Try again!")
  }

  function getLeaderboard(): LeaderEntry[] {
    const map: Record<string, LeaderEntry> = {}
    for (const sq of squares) {
      if (!sq.claimedBy) continue
      if (!map[sq.claimedBy]) map[sq.claimedBy] = { name: sq.claimedBy, hits: 0, total: 0, squares: [] }
      map[sq.claimedBy].total++
      map[sq.claimedBy].squares.push(sq)
      if (sq.hit === true) map[sq.claimedBy].hits++
    }
    return Object.values(map).sort((a, b) => b.hits - a.hits || a.name.localeCompare(b.name))
  }

  const claimed = squares.filter(s => s.claimedBy).length
  const available = squares.filter(s => !s.claimedBy).length
  const hits = squares.filter(s => s.hit === true).length
  const leaderboard = getLeaderboard()
  const topHits = leaderboard[0]?.hits ?? 0
  const winners = leaderboard.filter(e => e.hits === topHits && topHits > 0)

  function squareColor(sq: Square) {
    if (sq.hit === true) return "from-emerald-500/30 to-green-400/20 border-emerald-400/60"
    if (sq.hit === false) return "from-gray-700/30 to-gray-800/20 border-gray-600/30 opacity-50"
    if (sq.claimedBy) return "from-amber-500/25 to-yellow-400/15 border-amber-400/50"
    return "from-pink-500/20 to-purple-500/20 border-pink-500/30 hover:border-pink-400/70 hover:from-pink-500/30 hover:to-purple-500/30 cursor-pointer"
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
          <RefreshCw className="w-8 h-8 text-pink-400" />
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen px-4 py-8 md:px-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
        <div className="text-5xl mb-2 float-emoji">🎂</div>
        <h1 className="text-4xl md:text-5xl font-black tracking-tight shimmer-text mb-1">
          Cassidy&apos;s 21st Birthday Board
        </h1>
        <p className="text-purple-300/80 text-sm md:text-base mt-2">
          July 4th Week · Buckhead, Atlanta · Pick your prediction!
        </p>
        <div className="flex justify-center gap-3 mt-4 flex-wrap">
          <Badge className="bg-pink-500/20 text-pink-300 border-pink-500/30 px-3 py-1">🟣 {available} available</Badge>
          <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 px-3 py-1">🟡 {claimed} claimed</Badge>
          {hits > 0 && (
            <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 px-3 py-1">✅ {hits} confirmed!</Badge>
          )}
        </div>
      </motion.div>

      <Tabs defaultValue="board" className="w-full max-w-6xl mx-auto">
        <TabsList className="grid w-full grid-cols-2 mb-6 bg-purple-950/60 border border-purple-700/30">
          <TabsTrigger value="board" className="data-[state=active]:bg-pink-500/30 data-[state=active]:text-pink-200">
            🎲 The Board
          </TabsTrigger>
          <TabsTrigger value="leaderboard" className="data-[state=active]:bg-amber-500/30 data-[state=active]:text-amber-200">
            🏆 Leaderboard
          </TabsTrigger>
        </TabsList>

        {/* BOARD TAB */}
        <TabsContent value="board">
          <p className="text-center text-purple-300/70 text-sm mb-6">
            Tap any <span className="text-pink-400">pink square</span> to claim your prediction. One square per person!
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-3">
            {squares.map((sq, i) => (
              <motion.div
                key={sq.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: pulse === sq.id ? [1, 1.1, 1] : 1 }}
                transition={{ delay: i * 0.04, duration: 0.3 }}
                onClick={() => {
                  if (sq.hit === true && sq.photo) { setLightboxPhoto(sq); return }
                  if (!sq.claimedBy && sq.hit === null) { setSelected(sq); setClaimName(""); setClaimError(""); setClaimSuccess(false) }
                }}
                className={cn(
                  "relative rounded-xl border bg-gradient-to-br p-3 flex flex-col items-center justify-center text-center gap-1 min-h-[100px] transition-all duration-200",
                  squareColor(sq),
                  sq.hit === true && sq.photo ? "cursor-zoom-in" : ""
                )}
              >
                <span className="absolute top-1.5 left-2 text-xs text-white/30 font-mono">{sq.id}</span>

                {/* Photo thumbnail overlay on hit squares */}
                {sq.hit === true && sq.photo && (
                  <div className="absolute inset-0 rounded-xl overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={sq.photo} alt="proof" className="w-full h-full object-cover opacity-40" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-1 right-1">
                      <Camera className="w-3 h-3 text-white/70" />
                    </div>
                  </div>
                )}

                {sq.hit === true && <CheckCircle className="absolute top-1.5 right-1.5 w-4 h-4 text-emerald-400 z-10" />}
                {sq.hit === false && <XCircle className="absolute top-1.5 right-1.5 w-4 h-4 text-gray-500" />}

                <span className="text-2xl relative z-10">{sq.emoji}</span>
                <p className="text-white/90 text-[10px] leading-tight font-medium line-clamp-3 relative z-10">
                  {sq.prediction}
                </p>
                {sq.claimedBy && (
                  <span className="text-amber-300 text-[9px] font-bold truncate w-full text-center mt-0.5 relative z-10">
                    📌 {sq.claimedBy}
                  </span>
                )}
                {!sq.claimedBy && sq.hit === null && (
                  <span className="text-pink-400/70 text-[9px] mt-0.5">tap to claim</span>
                )}
              </motion.div>
            ))}
          </div>

          <div className="flex justify-center mt-10">
            <button
              onClick={() => { setAdminOpen(true); setAdminPin(""); setAdminUnlocked(false); setAdminError("") }}
              className="flex items-center gap-2 text-purple-500/40 hover:text-purple-400/70 text-xs transition-colors"
            >
              <Lock className="w-3 h-3" /> Admin
            </button>
          </div>
        </TabsContent>

        {/* LEADERBOARD TAB */}
        <TabsContent value="leaderboard">
          <div className="max-w-2xl mx-auto space-y-4">
            <AnimatePresence>
              {winners.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-2xl bg-gradient-to-r from-amber-500/30 to-yellow-400/20 border border-amber-400/50 p-5 text-center"
                >
                  <Trophy className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                  <p className="text-amber-300 font-black text-lg">
                    {winners.map(w => w.name).join(" & ")} {winners.length === 1 ? "is" : "are"} winning!
                  </p>
                  <p className="text-amber-400/70 text-sm">{topHits} confirmed prediction{topHits !== 1 ? "s" : ""} so far 🎯</p>
                </motion.div>
              )}
            </AnimatePresence>

            {leaderboard.length === 0 ? (
              <div className="text-center text-purple-400/50 py-16">
                <Star className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>No squares claimed yet!</p>
                <p className="text-sm mt-1">Go pick one on the board 👈</p>
              </div>
            ) : (
              leaderboard.map((entry, i) => (
                <motion.div
                  key={entry.name}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={cn(
                    "rounded-xl border p-4",
                    i === 0 && entry.hits > 0
                      ? "bg-gradient-to-r from-amber-500/20 to-yellow-400/10 border-amber-400/40"
                      : "bg-purple-950/40 border-purple-700/30"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold text-white/60 w-6">
                        {i === 0 && entry.hits > 0 ? "🥇" : `${i + 1}.`}
                      </span>
                      <span className="font-bold text-white">{entry.name}</span>
                    </div>
                    <Badge className={cn(
                      "text-xs",
                      entry.hits > 0
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                        : "bg-purple-800/40 text-purple-400 border-purple-600/20"
                    )}>
                      ✅ {entry.hits} hit{entry.hits !== 1 ? "s" : ""}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {entry.squares.map(sq => (
                      <div key={sq.id} className="flex items-center gap-1">
                        {sq.hit === true && sq.photo ? (
                          <button
                            onClick={() => setLightboxPhoto(sq)}
                            className="rounded-lg overflow-hidden border-2 border-emerald-400/60 w-10 h-10 relative hover:border-emerald-300 transition-colors"
                            title={sq.prediction}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={sq.photo} alt={sq.prediction} className="w-full h-full object-cover" />
                            <span className="absolute inset-0 flex items-center justify-center text-sm">{sq.emoji}</span>
                          </button>
                        ) : (
                          <span
                            title={sq.prediction}
                            className={cn(
                              "text-sm rounded-lg px-2 py-0.5 border text-xs",
                              sq.hit === true
                                ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                                : sq.hit === false
                                ? "bg-gray-700/30 border-gray-600/20 text-gray-500 line-through"
                                : "bg-purple-800/30 border-purple-600/20 text-purple-300"
                            )}
                          >
                            {sq.emoji} #{sq.id}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* CLAIM MODAL */}
      <Dialog open={!!selected && !claimSuccess} onOpenChange={(o) => { if (!o) setSelected(null) }}>
        <DialogContent className="bg-purple-950 border-purple-700/50 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-center text-xl">
              <span className="text-3xl block mb-1">{selected?.emoji}</span>
              Claim this square!
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-center text-purple-200/80 text-sm bg-purple-900/40 rounded-lg p-3 leading-relaxed">
              &ldquo;{selected?.prediction}&rdquo;
            </p>
            <Input
              placeholder="Your name"
              value={claimName}
              onChange={e => { setClaimName(e.target.value); setClaimError("") }}
              onKeyDown={e => e.key === "Enter" && handleClaim()}
              className="bg-purple-900/40 border-purple-700/50 text-white placeholder:text-purple-400/50"
              autoFocus
            />
            {claimError && <p className="text-red-400 text-sm text-center">{claimError}</p>}
            <Button
              onClick={handleClaim}
              disabled={!claimName.trim()}
              className="w-full bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-400 hover:to-purple-400 text-white font-bold border-0"
            >
              Claim It! 🎯
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* CLAIM SUCCESS TOAST */}
      <AnimatePresence>
        {claimSuccess && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none"
          >
            <div className="bg-purple-950/90 border border-pink-500/50 rounded-2xl p-8 text-center shadow-2xl">
              <div className="text-6xl mb-3">🎉</div>
              <p className="text-2xl font-black text-white">{claimName}!</p>
              <p className="text-pink-300 mt-1">Your square is locked in!</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PHOTO LIGHTBOX */}
      <AnimatePresence>
        {lightboxPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
            onClick={() => setLightboxPhoto(null)}
          >
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.8 }}
              className="relative max-w-lg w-full"
              onClick={e => e.stopPropagation()}
            >
              <button
                onClick={() => setLightboxPhoto(null)}
                className="absolute -top-10 right-0 text-white/60 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
              <div className="rounded-2xl overflow-hidden border-2 border-emerald-400/50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={lightboxPhoto.photo!} alt="proof" className="w-full h-auto" />
              </div>
              <div className="mt-3 text-center">
                <p className="text-white font-bold text-lg">{lightboxPhoto.emoji} Confirmed! ✅</p>
                <p className="text-purple-300/80 text-sm">&ldquo;{lightboxPhoto.prediction}&rdquo;</p>
                {lightboxPhoto.claimedBy && (
                  <p className="text-amber-400 text-sm mt-1">📌 Called by {lightboxPhoto.claimedBy}</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADMIN MODAL */}
      <Dialog open={adminOpen} onOpenChange={o => { if (!o) { setAdminOpen(false); setAdminUnlocked(false); setResetConfirm(false) } }}>
        <DialogContent className="bg-purple-950 border-purple-700/50 text-white max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="w-4 h-4" /> Admin Panel
            </DialogTitle>
          </DialogHeader>

          {!adminUnlocked ? (
            <div className="space-y-3">
              <p className="text-purple-300/70 text-sm text-center">Enter admin PIN to mark results</p>
              <Input
                type="password"
                placeholder="PIN"
                value={adminPin}
                onChange={e => { setAdminPin(e.target.value); setAdminError("") }}
                onKeyDown={e => e.key === "Enter" && tryUnlock()}
                className="bg-purple-900/40 border-purple-700/50 text-white placeholder:text-purple-400/50 text-center tracking-widest"
              />
              {adminError && <p className="text-red-400 text-sm text-center">{adminError}</p>}
              <Button onClick={tryUnlock} className="w-full bg-purple-700 hover:bg-purple-600">Unlock</Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-emerald-400 text-sm text-center font-medium">✅ Unlocked! Mark squares + add proof photos.</p>
              <div className="space-y-2">
                {squares.map(sq => (
                  <div key={sq.id} className="rounded-lg bg-purple-900/30 p-2.5 border border-purple-700/20 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg w-8 text-center flex-shrink-0">{sq.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-white/80 truncate">{sq.prediction}</p>
                        {sq.claimedBy && (
                          <p className="text-amber-400/70 text-[10px]">📌 {sq.claimedBy}</p>
                        )}
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        <button
                          onClick={() => handleMark(sq.id, true)}
                          className={cn(
                            "rounded-lg px-2 py-1 text-xs font-bold border transition-all",
                            sq.hit === true
                              ? "bg-emerald-500 border-emerald-400 text-white"
                              : "bg-emerald-900/30 border-emerald-700/30 text-emerald-400 hover:bg-emerald-700/40"
                          )}
                        >
                          ✅
                        </button>
                        <button
                          onClick={() => handleMark(sq.id, false)}
                          className={cn(
                            "rounded-lg px-2 py-1 text-xs font-bold border transition-all",
                            sq.hit === false
                              ? "bg-red-500 border-red-400 text-white"
                              : "bg-red-900/30 border-red-700/30 text-red-400 hover:bg-red-700/40"
                          )}
                        >
                          ❌
                        </button>
                      </div>
                    </div>

                    {/* Photo upload row — only shown when square is marked as hit */}
                    {sq.hit === true && (
                      <div className="flex items-center gap-2 pl-10">
                        {sq.photo ? (
                          <div className="flex items-center gap-2 flex-1">
                            <div className="w-10 h-10 rounded-lg overflow-hidden border border-emerald-400/50 flex-shrink-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={sq.photo} alt="proof" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-emerald-400 text-xs">Photo added ✓</span>
                            <button
                              onClick={() => fileRefs.current[sq.id]?.click()}
                              className="text-purple-400/60 hover:text-purple-300 text-xs ml-auto"
                            >
                              Replace
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => fileRefs.current[sq.id]?.click()}
                            disabled={uploadingId === sq.id}
                            className="flex items-center gap-1.5 text-xs text-purple-300/70 hover:text-purple-200 border border-purple-600/30 hover:border-purple-500/50 rounded-lg px-3 py-1.5 transition-all"
                          >
                            {uploadingId === sq.id ? (
                              <><RefreshCw className="w-3 h-3 animate-spin" /> Uploading...</>
                            ) : uploadSuccess === sq.id ? (
                              <><CheckCircle className="w-3 h-3 text-emerald-400" /> Done!</>
                            ) : (
                              <><Upload className="w-3 h-3" /> Add proof photo</>
                            )}
                          </button>
                        )}
                        <input
                          ref={el => { fileRefs.current[sq.id] = el }}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => {
                            const file = e.target.files?.[0]
                            if (file) handlePhotoUpload(sq.id, file)
                            e.target.value = ""
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-purple-700/30">
                {!resetConfirm ? (
                  <button
                    onClick={() => setResetConfirm(true)}
                    className="text-xs text-red-500/50 hover:text-red-400/70 w-full text-center transition-colors"
                  >
                    Reset entire board
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <Button onClick={handleReset} variant="destructive" className="flex-1 text-xs h-8">
                      Yes, reset everything
                    </Button>
                    <Button onClick={() => setResetConfirm(false)} variant="outline" className="flex-1 text-xs h-8 border-purple-700">
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
