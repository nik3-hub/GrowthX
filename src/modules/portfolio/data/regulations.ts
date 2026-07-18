/**
 * Curated regulatory knowledge pack — now multi-asset.
 *
 * For the hackathon prototype we ship a hand-curated set of RBI / SEBI /
 * Ministry-of-Finance / crypto-tax-style policy updates (each tagged with the
 * sectors AND asset classes they affect). The `regulatory_alerts` tool maps
 * these onto the investor's actual exposures so only relevant items surface.
 */
export interface Regulation {
    id: string;
    title: string;
    body: string;
    source: 'SEBI' | 'RBI' | 'Ministry of Finance' | 'CBDT';
    effective_date: string;
    /** Sectors / exposures this regulation touches, used for relevance matching. */
    affected_exposure: string[];
    /** Coarse impact estimate for ranking. */
    relevance: 'high' | 'medium' | 'low';
}

export const STATIC_REGULATIONS: Regulation[] = [
    // ── Crypto ──
    {
        id: 'crypto-tax-115bbh-2025',
        title: 'Crypto gains taxed at flat 30% under Section 115BBH; 1% TDS applies on transfers',
        body: 'Virtual digital asset gains are taxed at a flat 30% (no slab benefit, no loss set-off against other income). A 1% TDS is deducted on every transfer above threshold. This materially raises the effective cost of high crypto allocation.',
        source: 'CBDT',
        effective_date: '2025-04-01',
        affected_exposure: ['Crypto', 'crypto'],
        relevance: 'high',
    },
    {
        id: 'rbi-cbdc-stance-2026',
        title: 'RBI reaffirms caution on private crypto while expanding CBDC (eRupee) pilots',
        body: 'The central bank reiterated its caution on private cryptocurrencies while widening the retail CBDC pilot. No ban, but regulatory uncertainty persists for holders.',
        source: 'RBI',
        effective_date: '2026-06-30',
        affected_exposure: ['Crypto', 'crypto'],
        relevance: 'medium',
    },
    // ── Metals ──
    {
        id: 'gold-import-duty-2026',
        title: 'Gold import duty cut lowers landed cost; supports digital gold & SGB demand',
        body: 'A reduction in the gold import duty has lowered landed costs, modestly benefiting digital-gold, SGB and gold-ETF investors.',
        source: 'Ministry of Finance',
        effective_date: '2026-07-01',
        affected_exposure: ['Metals', 'metal', 'gold', 'digital_gold', 'sgb'],
        relevance: 'medium',
    },
    {
        id: 'sgb-closure-2024',
        title: 'Sovereign Gold Bond scheme: fresh issuance paused, existing bonds trade on exchanges',
        body: 'Fresh SGB issuance has been paused; outstanding series continue to trade on exchanges and remain redeemable on their interest-due dates.',
        source: 'RBI',
        effective_date: '2024-11-01',
        affected_exposure: ['Metals', 'metal', 'sgb'],
        relevance: 'low',
    },
    // ── Mutual funds ──
    {
        id: 'sebi-mf-ter-2026',
        title: 'SEBI tightens total expense ratio (TER) norms for mutual funds',
        body: 'Markets regulator has further rationalised TER limits across equity and debt schemes, slightly improving net returns for unit holders.',
        source: 'SEBI',
        effective_date: '2026-05-20',
        affected_exposure: ['mutual_fund', 'Debt', 'Diversified'],
        relevance: 'medium',
    },
    {
        id: 'sebi-mf-reclassification-2026',
        title: 'SEBI mutual fund reclassification: stricter category definitions for equity schemes',
        body: 'Updated category definitions (large/mid/small/flexi cap) require AMCs to align portfolios, reducing style drift for index and sectoral funds.',
        source: 'SEBI',
        effective_date: '2026-04-15',
        affected_exposure: ['mutual_fund', 'Diversified'],
        relevance: 'low',
    },
    // ── Equity / market ──
    {
        id: 'sebi-smallcap-disclosure-2026',
        title: 'SEBI tightens disclosure & ASM norms for smallcap and midcap stocks',
        body: 'Enhanced attribution disclosures for AMCs and additional surveillance on volatile smallcap names, aimed at protecting retail investors from sharp drawdowns.',
        source: 'SEBI',
        effective_date: '2026-07-15',
        affected_exposure: ['Smallcap', 'Consumer Tech'],
        relevance: 'high',
    },
    {
        id: 'rbi-policy-rate-2026',
        title: 'RBI holds policy repo rate; private bank NIMs in focus',
        body: 'The Monetary Policy Committee kept the repo rate unchanged while signalling a cautious stance. Net interest margins of private banks are expected to remain stable.',
        source: 'RBI',
        effective_date: '2026-07-10',
        affected_exposure: ['Banking'],
        relevance: 'high',
    },
    {
        id: 'sebi-esg-disclosure-2026',
        title: 'SEBI mandates enhanced BRSR (ESG) disclosures for top-listed entities',
        body: 'Listed companies above a market-cap threshold must publish Business Responsibility & Sustainability Reports with assured Scope-3 emissions data.',
        source: 'SEBI',
        effective_date: '2026-06-20',
        affected_exposure: ['Energy', 'FMCG', 'Pharma'],
        relevance: 'medium',
    },
    {
        id: 'govt-gst-fcmg-2026',
        title: 'GST Council trims compensation cess on select FMCG categories',
        body: 'A targeted reduction in the compensation cess is expected to marginally improve margins for staple FMCG producers.',
        source: 'Ministry of Finance',
        effective_date: '2026-06-12',
        affected_exposure: ['FMCG'],
        relevance: 'low',
    },
];
