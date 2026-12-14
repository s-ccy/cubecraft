declare module 'cubejs' {
  class Cube {
    center: number[]
    cp: number[]
    co: number[]
    ep: number[]
    eo: number[]
    static initSolver(): void
    static fromString(facelets: string): Cube
    static scramble(): string
    solve(maxDepth?: number, maxTime?: number): string
    asString(): string
    move(moves: string): Cube
    multiply(other: Cube): Cube
    isSolved(): boolean
  }
  export default Cube
}
