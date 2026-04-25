import { AIConfig, ChatMessage, ChatResponse, AIStatus } from './types'

const DEFAULT_CONFIG: Partial<AIConfig> = {
  url: 'https://api.modelarts-maas.com/openai/v1',
  apiKey: 'De3QNcDVAiwHhuTTTz4S6opgg8ACen3zZixMmKFMY-4MhUDSkvsgDbk8gRPhb7iqAmXWgs60ZJGvlZ5LMFP5Ig',
  model: 'glm-5',
  timeout: 30000,
}

export class AIClient {
  private config: AIConfig

  constructor(config?: Partial<AIConfig>) {
    this.config = {
      url: config?.url || process.env.AI_CLASSIFIER_URL || DEFAULT_CONFIG.url!,
      apiKey: config?.apiKey || process.env.AI_CLASSIFIER_KEY || DEFAULT_CONFIG.apiKey!,
      model: config?.model || process.env.AI_CLASSIFIER_MODEL || DEFAULT_CONFIG.model!,
      timeout: config?.timeout || parseInt(process.env.AI_CLASSIFIER_TIMEOUT || '30000'),
    }
  }

  async chat(messages: ChatMessage[]): Promise<string> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout)

    try {
      const response = await fetch(`${this.config.url}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages,
          temperature: 0.3,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`AI API error: ${response.status} - ${errorText}`)
      }

      const data: ChatResponse = await response.json()
      return data.choices[0].message.content
    } catch (error) {
      clearTimeout(timeoutId)
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('AI 服务超时，请稍后重试')
      }
      throw error
    }
  }

  async healthCheck(): Promise<AIStatus> {
    const start = Date.now()
    try {
      await this.chat([{ role: 'user', content: 'ping' }])
      return {
        healthy: true,
        model: this.config.model,
        latency: Date.now() - start,
      }
    } catch (error) {
      return {
        healthy: false,
        model: this.config.model,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  getConfig(): AIConfig {
    return { ...this.config }
  }
}

let defaultClient: AIClient | null = null

export function getAIClient(): AIClient {
  if (!defaultClient) {
    defaultClient = new AIClient()
  }
  return defaultClient
}
