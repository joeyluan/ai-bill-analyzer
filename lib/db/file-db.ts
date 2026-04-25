import fs from 'fs'
import path from 'path'

const DATA_DIR = path.join(process.cwd(), 'data')
const CONFIG_FILE = path.join(DATA_DIR, 'email-config.json')
const BILLS_FILE = path.join(DATA_DIR, 'bills.json')
const CATEGORIES_FILE = path.join(DATA_DIR, 'categories.json')

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
}

export const db = {
  emailConfig: {
    get() {
      try {
        if (fs.existsSync(CONFIG_FILE)) {
          return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'))
        }
        return null
      } catch {
        return null
      }
    },
    
    save(data: any) {
      fs.writeFileSync(CONFIG_FILE, JSON.stringify(data, null, 2))
      return data
    }
  },
  
  bills: {
    getAll() {
      try {
        if (fs.existsSync(BILLS_FILE)) {
          return JSON.parse(fs.readFileSync(BILLS_FILE, 'utf-8'))
        }
        return []
      } catch {
        return []
      }
    },
    
    save(bill: any) {
      const bills = this.getAll()
      bills.push(bill)
      fs.writeFileSync(BILLS_FILE, JSON.stringify(bills, null, 2))
      return bill
    },
    
    saveAll(bills: any[]) {
      fs.writeFileSync(BILLS_FILE, JSON.stringify(bills, null, 2))
      return bills
    },
    
    findById(id: string) {
      const bills = this.getAll()
      return bills.find((b: any) => b.id === id)
    },
    
    findByMessageId(messageId: string) {
      const bills = this.getAll()
      return bills.find((b: any) => b.emailMessageId === messageId)
    },
    
    update(id: string, updates: any) {
      const bills = this.getAll()
      const index = bills.findIndex((b: any) => b.id === id)
      if (index >= 0) {
        bills[index] = { ...bills[index], ...updates, updatedAt: new Date().toISOString() }
        fs.writeFileSync(BILLS_FILE, JSON.stringify(bills, null, 2))
        return bills[index]
      }
      return null
    }
  },
  
  billItems: {
    getById(itemId: string) {
      const bills = db.bills.getAll()
      for (const bill of bills) {
        const item = bill.items?.find((i: any) => i.id === itemId)
        if (item) return { ...item, billId: bill.id }
      }
      return null
    },
    
    getByIds(itemIds: string[]) {
      const result: any[] = []
      const bills = db.bills.getAll()
      for (const bill of bills) {
        for (const item of (bill.items || [])) {
          if (itemIds.includes(item.id)) {
            result.push({ ...item, billId: bill.id })
          }
        }
      }
      return result
    },
    
    update(itemId: string, updates: any) {
      const bills = db.bills.getAll()
      for (const bill of bills) {
        const item = bill.items?.find((i: any) => i.id === itemId)
        if (item) {
          Object.assign(item, updates)
          break
        }
      }
      fs.writeFileSync(BILLS_FILE, JSON.stringify(bills, null, 2))
    },
    
    batchUpdate(itemIds: string[], updates: any[]) {
      const bills = db.bills.getAll()
      const itemMap = new Map<string, any>()
      
      for (const bill of bills) {
        for (const item of (bill.items || [])) {
          itemMap.set(item.id, item)
        }
      }

      for (let i = 0; i < itemIds.length; i++) {
        const item = itemMap.get(itemIds[i])
        if (item && updates[i]) {
          Object.assign(item, updates[i])
        }
      }

      fs.writeFileSync(BILLS_FILE, JSON.stringify(bills, null, 2))
    }
  },
  
  categories: {
    getAll() {
      try {
        if (fs.existsSync(CATEGORIES_FILE)) {
          return JSON.parse(fs.readFileSync(CATEGORIES_FILE, 'utf-8'))
        }
        return []
      } catch {
        return []
      }
    },
    
    saveAll(categories: any[]) {
      fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(categories, null, 2))
      return categories
    },
    
    findById(id: string) {
      const categories = this.getAll()
      return categories.find((c: any) => c.id === id)
    }
  },

  classifications: {
    save(itemId: string, result: any) {
      db.billItems.update(itemId, {
        categoryId: result.categoryId,
        confidence: result.confidence,
        classificationReason: result.reason,
        classifiedBy: result.classifiedBy,
        classifiedAt: new Date().toISOString()
      })
    },

    batchSave(itemIds: string[], results: any[]) {
      const updates = results.map(r => ({
        categoryId: r.categoryId,
        confidence: r.confidence,
        classificationReason: r.reason,
        classifiedBy: r.classifiedBy,
        classifiedAt: new Date().toISOString()
      }))
      db.billItems.batchUpdate(itemIds, updates)
    }
  },

  analysis: {
    save(period: string, result: any) {
      const file = path.join(DATA_DIR, `analysis-${period}.json`)
      fs.writeFileSync(file, JSON.stringify({
        ...result,
        updatedAt: new Date().toISOString()
      }, null, 2))
    },

    get(period: string) {
      const file = path.join(DATA_DIR, `analysis-${period}.json`)
      try {
        return JSON.parse(fs.readFileSync(file, 'utf-8'))
      } catch {
        return null
      }
    }
  }
}
