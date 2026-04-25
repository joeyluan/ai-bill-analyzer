import Imap from 'node-imap'
import { simpleParser, ParsedMail } from 'mailparser'
import { decrypt } from '../crypto/encryption'

export interface EmailConfig {
  emailAccount: string
  encryptedPassword: string
  imapServer: string
  imapPort: number
  folderName: string
}

export interface SearchCriteria {
  startDate: Date
  endDate: Date
  from?: string
}

export interface EmailMessage {
  messageId: string
  subject: string
  from: string
  date: Date
  text?: string
  html?: string
  attachments: Array<{
    filename: string
    contentType: string
    content: Buffer
  }>
}

export class EmailClient {
  private config: EmailConfig
  private imap: Imap | null = null

  constructor(config: EmailConfig) {
    this.config = config
  }

  async connect(): Promise<Imap> {
    return new Promise((resolve, reject) => {
      const password = decrypt(this.config.encryptedPassword)
      
      this.imap = new Imap({
        user: this.config.emailAccount,
        password: password,
        host: this.config.imapServer,
        port: this.config.imapPort,
        tls: true,
        tlsOptions: { rejectUnauthorized: false },
        authTimeout: 10000,
        connTimeout: 10000,
      })

      this.imap.once('ready', () => {
        resolve(this.imap!)
      })

      this.imap.once('error', (err: Error) => {
        reject(new Error(`IMAP connection failed: ${err.message}`))
      })

      this.imap.once('end', () => {
        this.imap = null
      })

      this.imap.connect()
    })
  }

  async disconnect(): Promise<void> {
    return new Promise((resolve) => {
      if (this.imap) {
        this.imap.once('end', () => resolve())
        this.imap.end()
      } else {
        resolve()
      }
    })
  }

  async getFolders(): Promise<string[]> {
    const imap = await this.connect()

    return new Promise((resolve, reject) => {
      imap.getBoxes((err, boxes) => {
        if (err) {
          reject(new Error(`Failed to get folders: ${err.message}`))
          return
        }

        const folders: string[] = []
        
        const extractFolders = (boxObj: any, prefix: string = '') => {
          for (const [name, box] of Object.entries(boxObj)) {
            const boxData = box as any
            const fullName = prefix ? `${prefix}${boxData.delimiter}${name}` : name
            folders.push(fullName)
            
            if (boxData.children) {
              extractFolders(boxData.children, fullName)
            }
          }
        }
        
        extractFolders(boxes)
        resolve(folders)
      })
    })
  }

  async fetchMessages(
    folder: string,
    criteria: SearchCriteria
  ): Promise<EmailMessage[]> {
    const imap = await this.connect()

    return new Promise((resolve, reject) => {
      imap.openBox(folder, false, (err) => {
        if (err) {
          reject(new Error(`Failed to open folder: ${err.message}`))
          return
        }

        const searchCriteria: any[] = [
          ['SINCE', criteria.startDate],
          ['BEFORE', criteria.endDate],
        ]

        // 注意：不使用FROM条件，因为招商银行邮件的发件人可能不是"招商银行"
        // 通过主题筛选来过滤更可靠
        // if (criteria.from) {
        //   searchCriteria.push(['FROM', criteria.from])
        // }

        console.log('IMAP search criteria:', searchCriteria)
        console.log('Folder:', folder)

        imap.search(searchCriteria, (err, uids) => {
          if (err) {
            reject(new Error(`Search failed: ${err.message}`))
            return
          }

          if (!uids || uids.length === 0) {
            resolve([])
            return
          }

          const fetch = imap.fetch(uids, {
            bodies: '',
            struct: true,
          })

          const messages: EmailMessage[] = []
          const promises: Promise<void>[] = []

          fetch.on('message', (msg) => {
            const promise = new Promise<void>((resolveMsg) => {
              let headers: Buffer = Buffer.from('')
              let body: Buffer = Buffer.from('')

              msg.on('body', (stream, info) => {
                stream.on('data', (chunk: Buffer) => {
                  if (info.which === 'HEADER') {
                    headers = Buffer.concat([headers, chunk])
                  } else {
                    body = Buffer.concat([body, chunk])
                  }
                })

                stream.once('end', async () => {
                  try {
                    const rawEmail = Buffer.concat([headers, body])
                    const parsed: ParsedMail = await simpleParser(rawEmail)

                    messages.push({
                      messageId: parsed.messageId || '',
                      subject: parsed.subject || '',
                      from: parsed.from?.text || '',
                      date: parsed.date || new Date(),
                      text: parsed.text,
                      html: parsed.html,
                      attachments: (parsed.attachments || []).map((att) => ({
                        filename: att.filename || 'unknown',
                        contentType: att.contentType || 'application/octet-stream',
                        content: att.content,
                      })),
                    })
                  } catch (error) {
                    console.error('Failed to parse email:', error)
                  }
                  resolveMsg()
                })
              })
            })

            promises.push(promise)
          })

          fetch.once('error', (err) => {
            reject(new Error(`Fetch failed: ${err.message}`))
          })

          fetch.once('end', async () => {
            await Promise.all(promises)
            resolve(messages)
          })
        })
      })
    })
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.connect()
      await this.disconnect()
      return true
    } catch (error) {
      console.error('Connection test failed:', error)
      return false
    }
  }
}
