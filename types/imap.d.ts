declare module 'node-imap' {
  interface ImapOptions {
    user: string
    password: string
    host: string
    port: number
    tls?: boolean
    tlsOptions?: any
    connTimeout?: number
    authTimeout?: number
    keepalive?: boolean
  }

  interface Box {
    name: string
    delimiter: string
    attribs?: string[]
    children?: Box[]
  }

  interface Message {
    'body-stream'?: (section: string, info: any) => void
    on(event: 'body', listener: (stream: NodeJS.ReadableStream, info: any) => void): void
    on(event: 'attributes', listener: (attrs: any) => void): void
    on(event: 'end', listener: () => void): void
    on(event: string, listener: Function): void
  }

  class Imap extends EventEmitter {
    constructor(options: ImapOptions)
    connect(): void
    end(): void
    destroy(): void
    getBoxes(callback: (err: Error | null, boxes: { [key: string]: Box }) => void): void
    openBox(boxName: string, readOnly: boolean, callback: (err: Error | null, box: any) => void): void
    search(criteria: any[], callback: (err: Error | null, uids: number[]) => void): void
    fetch(uids: number[] | string, options: any): Imap
    move(uids: number[] | string, boxName: string, callback: (err: Error | null) => void): void
    addFlags(uids: number[] | string, flags: string[], callback: (err: Error | null) => void): void
    delFlags(uids: number[] | string, flags: string[], callback: (err: Error | null) => void): void
    on(event: 'ready', listener: () => void): this
    on(event: 'error', listener: (err: Error) => void): this
    on(event: 'close', listener: () => void): this
    on(event: 'end', listener: () => void): this
    on(event: 'message', listener: (msg: Message, seqno: number) => void): this
    on(event: 'mail', listener: (numNewMsgs: number) => void): this
    on(event: string, listener: Function): this
    once(event: 'ready', listener: () => void): this
    once(event: 'error', listener: (err: Error) => void): this
    once(event: 'close', listener: () => void): this
    once(event: 'end', listener: () => void): this
    once(event: string, listener: Function): this
  }

  export = Imap
}

declare module 'mailparser' {
  interface ParsedMail {
    from?: { value: Array<{ address: string; name?: string }>; text?: string }
    to?: { value: Array<{ address: string; name?: string }>; text?: string }
    subject?: string
    date?: Date
    text?: string
    html?: string
    attachments?: Array<{
      contentType: string
      filename?: string
      content: Buffer
      size: number
    }>
    messageId?: string
    headers?: Map<string, string>
  }

  interface SimpleParserOptions {
    skipHtmlToText?: boolean
    skipTextToHtml?: boolean
    skipTextLinks?: boolean
  }

  function simpleParser(
    source: Buffer | string | NodeJS.ReadableStream,
    options?: SimpleParserOptions,
    callback?: (err: Error | null, parsed: ParsedMail) => void
  ): Promise<ParsedMail>

  export { simpleParser, ParsedMail }
}
