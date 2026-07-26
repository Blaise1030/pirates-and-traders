import seedrandom from 'seedrandom'

export class Rng {
  private rng: seedrandom.PRNG
  private counter = 0

  constructor(seed: string) {
    this.rng = seedrandom(seed)
  }

  next(): number {
    this.counter += 1
    return this.rng()
  }

  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min
  }

  chance(p: number): boolean {
    return this.next() < p
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error('Rng.pick on empty list')
    return items[this.int(0, items.length - 1)]!
  }

  shuffle<T>(items: readonly T[]): T[] {
    const arr = [...items]
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = this.int(0, i)
      const tmp = arr[i]!
      arr[i] = arr[j]!
      arr[j] = tmp
    }
    return arr
  }
}
