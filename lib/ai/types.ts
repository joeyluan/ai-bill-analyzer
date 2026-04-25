export interface AIConfig {
  url: string
  apiKey: string
  model: string
  timeout?: number
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface ChatResponse {
  id: string
  choices: Array<{
    message: {
      role: string
      content: string
    }
    finish_reason: string
  }>
}

export interface ClassificationResult {
  categoryId: string | null
  confidence: number
  reason: string
  classifiedBy?: 'rule' | 'ai'
  aiError?: string
}

export interface AnalysisResult {
  summary: string
  suggestions: string[]
  risks: string[]
  highlights: string[]
}

export interface AIStatus {
  healthy: boolean
  model: string
  latency?: number
  error?: string
}
