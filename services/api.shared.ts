// services/api.shared.ts

export const sensations = [
  "Headache",
  "Hot Flash",
  "Brain Fog",
  "Fatigue",
  "Bloating",
  "Irritability",
] as const

export type Sensation = (typeof sensations)[number]

export type DailyLog = {
  mood?: "Happy" | "Calm" | "Energetic" | "Tired" | "Anxious" | "Okay" | "Stressed" | null
  sleep?: number | null
  note?: string | null
  sensations?: string[] | null
}
