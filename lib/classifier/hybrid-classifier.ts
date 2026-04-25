import { CategoryClassifier, Category, BillItemForClassify } from './category-classifier'
import { AIClassifier, AIClassifyResult } from './ai-classifier'
import { ClassificationResult } from '../ai/types'
import { getAIClient } from '../ai/client'
import { db } from '../db/file-db'

export interface HybridClassifierConfig {
  categories: Category[]
}

export class HybridClassifier {
  private ruleClassifier: CategoryClassifier
  private aiClassifier: AIClassifier
  private categories: Category[]

  constructor(config: HybridClassifierConfig) {
    this.categories = config.categories
    this.ruleClassifier = new CategoryClassifier(config.categories)
    this.aiClassifier = new AIClassifier(getAIClient())
  }

  async classify(item: BillItemForClassify): Promise<AIClassifyResult> {
    const results = await this.batchClassify([item])
    return results[0]
  }

  async batchClassify(items: BillItemForClassify[]): Promise<AIClassifyResult[]> {
    if (items.length === 0) return []

    const aiClient = getAIClient()
    const aiStatus = await aiClient.healthCheck()

    if (aiStatus.healthy) {
      console.log('Using AI classifier')
      try {
        const aiResults = await this.aiClassifier.classifyBatch(items)
        
        const categoryMap = new Map<string, Category>()
        for (const cat of this.categories) {
          categoryMap.set(cat.name, cat)
        }
        
        return aiResults.map(result => {
          let category = categoryMap.get(result.categoryName || '')
          
          if (!category && result.categoryName) {
            const newCategory: Category = {
              id: `cat-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
              name: result.categoryName,
              icon: result.categoryIcon || '📦',
              color: result.categoryColor || '#95A5A6',
              keywords: [],
              priority: 1,
              userId: 'default-user',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
            
            this.categories.push(newCategory)
            categoryMap.set(result.categoryName, newCategory)
            
            try {
              db.categories.saveAll(this.categories)
              console.log(`Created new category: ${result.categoryName}`)
            } catch (e) {
              console.error('Failed to save new category:', e)
            }
            
            category = newCategory
          }
          
          return {
            ...result,
            categoryId: category?.id || null,
          }
        })
      } catch (error) {
        console.error('AI classify failed, falling back to rule classifier:', error)
        return this.fallbackToRule(items)
      }
    }

    console.log('AI unavailable, using rule classifier')
    return this.fallbackToRule(items)
  }

  private async fallbackToRule(items: BillItemForClassify[]): Promise<AIClassifyResult[]> {
    const ruleResults = await this.ruleClassifier.batchClassify(items)
    
    return ruleResults.map(r => {
      const category = this.categories.find(c => c.id === r.categoryId)
      return {
        categoryId: r.categoryId,
        categoryName: category?.name || '其他支出',
        categoryIcon: category?.icon || '📦',
        categoryColor: category?.color || '#95A5A6',
        confidence: r.confidence,
        reason: r.reason,
        classifiedBy: 'rule' as const,
      }
    })
  }

  getCategories(): Category[] {
    return this.categories
  }
}
