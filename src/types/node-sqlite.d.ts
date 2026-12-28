// The app runs on Node 22. The pinned Node 20 typings predate the built-in SQLite API.
declare module 'node:sqlite' {
  type Param = string | number | null
  export class DatabaseSync {
    constructor(file: string, options?: { readOnly?: boolean })
    exec(sql: string): void
    prepare(sql: string): {
      get(...args: Param[]): unknown
      all(...args: Param[]): unknown[]
      run(...args: Param[]): void
    }
    close(): void
  }
}
