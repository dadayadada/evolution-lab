interface Creature {
  uid: number;
  skill?: number;
  n: number;
  g: number[];
  v: number[];
  dna: number[];
  gen: number;
  family: number[][];

  tested: boolean;
  known: Record<number, number>;
  origin?: any;
}
