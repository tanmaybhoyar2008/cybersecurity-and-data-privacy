import { CATEGORY_METADATA, normalizeForCategory } from './classifier';
import { PIICategory } from '../types';

/**
 * Volatile in-memory pseudonymizer.
 * Assigns stable, category-scoped placeholders (e.g. EMAIL_01, PHONE_01)
 * for repeated values during an active session.
 * Never persists mappings to disk or browser storage.
 */
export class SessionPseudonymizer {
  private readonly mappings = new Map<string, string>();
  private readonly counters = new Map<PIICategory, number>();

  getPlaceholder(category: PIICategory, rawValue: string): string {
    const normalized = normalizeForCategory(category, rawValue);
    const key = `${category}::${normalized}`;

    const existing = this.mappings.get(key);
    if (existing) {
      return existing;
    }

    const nextCount = (this.counters.get(category) ?? 0) + 1;
    this.counters.set(category, nextCount);

    const prefix = CATEGORY_METADATA[category].pseudonymPrefix;
    const suffix = String(nextCount).padStart(2, '0');
    const placeholder = `${prefix}_${suffix}`;

    this.mappings.set(key, placeholder);
    return placeholder;
  }

  getCountersSnapshot(): Record<PIICategory, number> {
    const result = {} as Record<PIICategory, number>;
    (Object.keys(CATEGORY_METADATA) as PIICategory[]).forEach((cat) => {
      result[cat] = this.counters.get(cat) ?? 0;
    });
    return result;
  }

  getMappingCount(): number {
    return this.mappings.size;
  }

  clear(): void {
    this.mappings.clear();
    this.counters.clear();
  }
}
