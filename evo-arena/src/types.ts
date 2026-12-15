interface Creature {
  uid: number;
  breeds: number;
  wounded?: boolean;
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
