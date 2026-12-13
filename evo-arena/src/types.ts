// Состояние одного шага. Начальные значения задаёт fresh().
interface RunState {
  s: number;
  alt: number;
  ward: number;
  last: number;
  ail: number;
  h: number;
  e: number;
  k: number;
  m: number;
  j: number;
  r: number;
  b: number;
}
type Enemy = [name: string, hp: number, attack: number, speed: number, art: number, souls: number];
interface Creature {
  n: number;
  /** Наследуемые характеристики в порядке здоровье, атака, скорость, броня. */
  g: number[];
  /** Значения с учётом способности. */
  v: number[];
  origin: { power?: string; parents: number[]; area: number; price?: number } | null;
  power: string | null;
  chest?: boolean;
}
type Estimate = Awaited<ReturnType<typeof expectation>>;
interface CrossPreview {
  rule: string;
  mask: number[];
  raw: number[];
  est?: Estimate;
}
