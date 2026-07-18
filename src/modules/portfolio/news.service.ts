import { Injectable } from '@nitrostack/core';
import { STATIC_NEWS, type NewsItem } from './data/news.js';
import { STATIC_REGULATIONS, type Regulation } from './data/regulations.js';

export interface RankedNews extends NewsItem {
    relevance_score: number;
    relevance: 'high' | 'medium' | 'low';
    linked_holdings: string[];
    reason: string;
}

export interface RankedRegulation extends Regulation {
    relevance: 'high' | 'medium' | 'low';
    reason: string;
}

/**
 * Relevance layer — the differentiator vs. a generic finance chatbot.
 *
 * Rather than dumping all market news, we score every item against the
 * investor's actual holdings + sector exposures and only surface what matters,
 * with a plain-language reason. Scoring weights:
 *
 *   +5  symbol / company directly mentioned
 *   +3  sector that's in the portfolio
 *   +2  regulatory item touching a held sector
 *   +1  macro tag relevant to held sectors
 */
@Injectable()
export class NewsService {
    rankNews(
        items: NewsItem[],
        heldSymbols: string[],
        heldSectors: string[],
        limit = 6,
    ): RankedNews[] {
        const heldSectorsLc = heldSectors.map((s) => s.toLowerCase());
        const scored = items.map((item) => {
            let score = 0;
            const linked: string[] = [];

            // +5 direct symbol hit
            for (const sym of item.mentioned_symbols) {
                if (heldSymbols.includes(sym)) {
                    score += 5;
                    linked.push(sym);
                }
            }
            // +3 sector overlap
            for (const tag of item.tags) {
                if (heldSectorsLc.includes(tag.toLowerCase())) score += 3;
            }
            // +1 macro relevance (macro tags that touch held sectors)
            if (item.tags.map((t) => t.toLowerCase()).includes('macro')) {
                for (const tag of item.tags) {
                    if (heldSectorsLc.includes(tag.toLowerCase())) {
                        score += 1;
                        break;
                    }
                }
            }

            const relevance: RankedNews['relevance'] = score >= 8 ? 'high' : score >= 5 ? 'medium' : score > 0 ? 'low' : 'low';
            const reason = this.explain(score, linked, item, heldSectorsLc);
            return { ...item, relevance_score: score, relevance, linked_holdings: dedupe(linked), reason };
        });

        return scored
            .filter((s) => s.relevance_score > 0)
            .sort((a, b) => b.relevance_score - a.relevance_score)
            .slice(0, limit);
    }

    /** Curated offline feed (used when no live news API is configured). */
    bundledNews(): NewsItem[] {
        return STATIC_NEWS;
    }

    /**
     * Map regulations onto the investor's held sectors. An item is relevant iff
     * at least one of its `affected_exposure` tags matches a held sector.
     */
    rankRegulations(heldSectors: string[]): RankedRegulation[] {
        const heldLc = heldSectors.map((s) => s.toLowerCase());
        return STATIC_REGULATIONS
            .map((reg) => {
                const hits = reg.affected_exposure.filter((e) => heldLc.includes(e.toLowerCase()));
                const reason = hits.length
                    ? `Affects ${hits.join(', ')} — present in your portfolio.`
                    : 'No direct overlap with your current exposures.';
                return { ...reg, relevance: hits.length ? reg.relevance : 'low', reason };
            })
            .filter((r) => r.reason.startsWith('Affects'))
            .sort((a, b) => sev(b.relevance) - sev(a.relevance));
    }

    private explain(
        score: number,
        linked: string[],
        item: NewsItem,
        heldSectorsLc: string[],
    ): string {
        if (linked.length && score >= 5) {
            return `Directly references ${linked.join(', ')} held in your portfolio.`;
        }
        const sectors = item.tags.filter((t) => heldSectorsLc.includes(t.toLowerCase()));
        if (sectors.length) return `Affects your ${sectors.join(', ')} exposure.`;
        if (score > 0) return 'Macro theme relevant to your allocation.';
        return 'Low direct relevance.';
    }
}

function dedupe<T>(arr: T[]): T[] {
    return Array.from(new Set(arr));
}
function sev(r: 'high' | 'medium' | 'low'): number {
    return r === 'high' ? 3 : r === 'medium' ? 2 : 1;
}
