/**
 * Core Question Generator
 * Framework: TypeScript / Next.js
 * Tidak menggunakan AI atau API eksternal.
 */

export type Seed = number | string;

export type Validator<T> = (value: T) => boolean;

export type WeightedItem<T> = {
  value: T;
  weight: number;
};

export type GenerateOptions<T> = {
  seed: Seed;
  maxAttempts?: number;
  build: (rng: RandomGenerator) => T;
  validate: Validator<T>;
};

export class RandomGenerator {
  private state: number;

  constructor(seed: Seed) {
    this.state = RandomGenerator.hashSeed(seed);
  }

  /**
   * Mengubah seed string/number menjadi state numerik.
   */
  private static hashSeed(seed: Seed): number {
    if (typeof seed === "number") {
      if (!Number.isFinite(seed)) {
        throw new Error("Seed harus berupa angka finite.");
      }

      return seed >>> 0;
    }

    let hash = 2166136261;

    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    return hash >>> 0;
  }

  /**
   * Menghasilkan angka pseudo-random antara 0 dan 1.
   * Algoritma Mulberry32.
   */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;

    let t = this.state;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Integer acak inklusif: min sampai max.
   */
  int(min: number, max: number): number {
    if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max) {
      throw new Error("Rentang integer tidak valid.");
    }

    const range = max - min + 1;

    if (range > 4294967296) {
      throw new Error("Rentang angka terlalu besar.");
    }

    return min + Math.floor(this.next() * range);
  }

  /**
   * Memilih satu item dari array.
   */
  pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error("Tidak bisa memilih dari array kosong.");
    }

    return items[this.int(0, items.length - 1)];
  }

  /**
   * Mengacak urutan array tanpa mengubah array asli.
   */
  shuffle<T>(items: readonly T[]): T[] {
    const result = [...items];

    for (let i = result.length - 1; i > 0; i--) {
      const j = this.int(0, i);

      [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
  }

  /**
   * Memilih sejumlah item tanpa duplikasi indeks.
   */
  sample<T>(items: readonly T[], count: number): T[] {
    if (!Number.isInteger(count) || count < 0) {
      throw new Error("Jumlah sampel harus integer >= 0.");
    }

    if (count > items.length) {
      throw new Error("Jumlah sampel melebihi item tersedia.");
    }

    return this.shuffle(items).slice(0, count);
  }

  /**
   * Memilih item berdasarkan bobot.
   * Bobot lebih tinggi = peluang lebih besar.
   */
  weightedPick<T>(items: readonly WeightedItem<T>[]): T {
    if (items.length === 0) {
      throw new Error("Daftar berbobot tidak boleh kosong.");
    }

    let totalWeight = 0;

    for (const item of items) {
      if (!Number.isFinite(item.weight) || item.weight < 0) {
        throw new Error("Bobot harus berupa angka >= 0.");
      }

      totalWeight += item.weight;
    }

    if (!Number.isFinite(totalWeight) || totalWeight <= 0) {
      throw new Error("Total bobot harus lebih dari nol.");
    }

    let target = this.next() * totalWeight;

    for (const item of items) {
      target -= item.weight;

      if (target < 0) {
        return item.value;
      }
    }

    // Perlindungan terhadap selisih floating point.
    return items[items.length - 1].value;
  }
}

/**
 * Membuat soal menggunakan builder dan validator.
 * Soal yang tidak lolos validasi akan dibuat ulang.
 */
export function generateValidated<T>(options: GenerateOptions<T>): T {
  const { seed, maxAttempts = 100, build, validate } = options;

  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new Error("maxAttempts minimal 1.");
  }

  const rng = new RandomGenerator(seed);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const question = build(rng);

    if (validate(question)) {
      return question;
    }
  }

  throw new Error(`Gagal membuat soal valid setelah ${maxAttempts} percobaan.`);
}
