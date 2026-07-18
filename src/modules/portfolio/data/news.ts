/**
 * Curated financial news pack — now multi-asset.
 *
 * Used as the offline fallback by `relevant_news` when no live news API key is
 * configured. Each item is pre-tagged with the symbols, sectors AND asset
 * classes it mentions so the relevance scorer has rich signal to match against
 * an investor's holdings (equity, metals, crypto, MF).
 */
export interface NewsItem {
    id: string;
    title: string;
    summary: string;
    source: string;
    url: string;
    published_at: string;
    /** Free-text sector / theme / asset-class tags. */
    tags: string[];
    /** Symbols explicitly referenced in the story. */
    mentioned_symbols: string[];
    /** Coarse sentiment signal for the market-mood extra. */
    sentiment: 'positive' | 'negative' | 'neutral';
}

export const STATIC_NEWS: NewsItem[] = [
    // ── Crypto ──
    {
        id: 'n-crypto-1',
        title: 'Bitcoin surges past ₹75L amid ETF inflows; ETH and SOL follow',
        summary: 'BTC led a broad crypto rally on strong ETF inflows, with ETH and SOL gaining alongside. Indian holders on CoinDCX/WazirX see notable paper gains.',
        source: 'CoinDesk',
        url: 'https://example.com/news/btc-rally',
        published_at: '2026-07-16T13:00:00Z',
        tags: ['Crypto', 'crypto', 'Macro'],
        mentioned_symbols: ['BTC', 'ETH', 'SOL'],
        sentiment: 'positive',
    },
    {
        id: 'n-crypto-2',
        title: 'RBI flags 1% TDS impact, mulls calibrated crypto policy',
        summary: 'The RBI noted that the 1% TDS has meaningfully affected crypto volumes and signalled openness to a calibrated framework. Tax clarity could lift sentiment.',
        source: 'Economic Times',
        url: 'https://example.com/news/rbi-tds',
        published_at: '2026-07-15T09:00:00Z',
        tags: ['Crypto', 'crypto', 'Regulation'],
        mentioned_symbols: ['BTC', 'ETH'],
        sentiment: 'neutral',
    },
    // ── Metals ──
    {
        id: 'n-metals-1',
        title: 'Gold scales new high after import duty cut; silver tracks firmer',
        summary: 'Gold prices firmed up after the import duty reduction, lifting digital-gold and gold-ETF NAVs. Silver tracked the move modestly.',
        source: 'Mint',
        url: 'https://example.com/news/gold-duty',
        published_at: '2026-07-15T11:30:00Z',
        tags: ['Metals', 'metal', 'gold', 'silver', 'Macro'],
        mentioned_symbols: ['GOLDBEES.NS', 'SILVERBEES.NS', 'DIGIGOLD', 'SGB2028'],
        sentiment: 'positive',
    },
    {
        id: 'n-metals-2',
        title: 'Sovereign Gold Bonds trade at premium as fresh issuance stays paused',
        summary: 'With new SGB issuance halted, outstanding bonds are trading at a premium on exchanges, rewarding long-term holders.',
        source: 'Business Standard',
        url: 'https://example.com/news/sgb-premium',
        published_at: '2026-07-14T15:00:00Z',
        tags: ['Metals', 'metal', 'sgb'],
        mentioned_symbols: ['SGB2028'],
        sentiment: 'positive',
    },
    // ── Mutual funds ──
    {
        id: 'n-mf-1',
        title: 'SEBI TER cut flows through to debt funds; index funds stay cheap',
        summary: 'The latest SEBI TER rationalisation has marginally improved net returns for debt and index fund holders.',
        source: 'Livemint',
        url: 'https://example.com/news/ter-cut',
        published_at: '2026-07-14T10:00:00Z',
        tags: ['mutual_fund', 'Debt', 'Diversified', 'Regulation'],
        mentioned_symbols: ['SBIdebtMF', 'HDFCliquidMF', 'NIFTYIndexMF'],
        sentiment: 'positive',
    },
    // ── Equity ──
    {
        id: 'n1',
        title: 'HDFC Bank Q1 net profit beats estimates; NIM holds steady',
        summary: 'India\u2019s largest private lender reported stronger-than-expected Q1 earnings, with stable net interest margins after the RBI held rates.',
        source: 'Economic Times',
        url: 'https://example.com/news/hdfc-q1',
        published_at: '2026-07-16T09:10:00Z',
        tags: ['Banking', 'Earnings', 'RBI'],
        mentioned_symbols: ['HDFCBANK.NS', 'ICICIBANK.NS'],
        sentiment: 'positive',
    },
    {
        id: 'n2',
        title: 'Reliance Industries rallies on strong Jio + retail user additions',
        summary: 'Reliance shares climbed after the company disclosed record subscriber additions across telecom and retail verticals.',
        source: 'Mint',
        url: 'https://example.com/news/reliance-rally',
        published_at: '2026-07-16T08:30:00Z',
        tags: ['Energy', 'Telecom', 'Retail'],
        mentioned_symbols: ['RELIANCE.NS'],
        sentiment: 'positive',
    },
    {
        id: 'n3',
        title: 'IT pack under pressure as US clients defer discretionary spend',
        summary: 'Tier-1 IT services firms face near-term demand headwinds as enterprise clients in North America slow discretionary projects.',
        source: 'Business Standard',
        url: 'https://example.com/news/it-headwinds',
        published_at: '2026-07-15T14:20:00Z',
        tags: ['IT', 'Earnings'],
        mentioned_symbols: ['TCS.NS', 'INFY.NS'],
        sentiment: 'negative',
    },
    {
        id: 'n5',
        title: 'Quick-commerce margins in focus as Zomato expands Blinkit store count',
        summary: 'Zomato\u2019s Blinkit unit continues aggressive store expansion, but analysts flag pressure on per-store profitability.',
        source: 'CNBC-TV18',
        url: 'https://example.com/news/zomato-blinkit',
        published_at: '2026-07-15T10:15:00Z',
        tags: ['Consumer Tech', 'Smallcap'],
        mentioned_symbols: ['ZOMATO.NS', 'NYKAA.NS'],
        sentiment: 'neutral',
    },
    {
        id: 'n6',
        title: 'FMCG majors pass on input-cost relief; volume growth returns',
        summary: 'Staple consumer-goods firms report improving rural volume growth as raw-material inflation eases.',
        source: 'Economic Times',
        url: 'https://example.com/news/fmcg-rural',
        published_at: '2026-07-14T13:45:00Z',
        tags: ['FMCG'],
        mentioned_symbols: ['HINDUNILVR.NS', 'ITC.NS'],
        sentiment: 'positive',
    },
    {
        id: 'n7',
        title: 'Pharma exporters gain on stronger US generic demand',
        summary: 'Indian pharmaceutical exporters see improved offtake in the US generics market, lifting sentiment for the sector.',
        source: 'Mint',
        url: 'https://example.com/news/pharma-generics',
        published_at: '2026-07-14T09:30:00Z',
        tags: ['Pharma'],
        mentioned_symbols: ['SUNPHARMA.NS'],
        sentiment: 'positive',
    },
    {
        id: 'n8',
        title: 'Rupee weakens against dollar; IT and pharma exporters supported',
        summary: 'A softer rupee is supportive of export-led sectors such as IT and pharma, while raising import costs for energy.',
        source: 'Reuters',
        url: 'https://example.com/news/rupee-weakens',
        published_at: '2026-07-13T16:00:00Z',
        tags: ['Macro', 'IT', 'Pharma', 'Energy'],
        mentioned_symbols: [],
        sentiment: 'neutral',
    },
];

/** Symbols on the market watchlist — covers all asset classes. */
export const MARKET_WATCHLIST: Array<{ symbol: string; name: string; sector: string }> = [
    { symbol: 'HDFCBANK.NS', name: 'HDFC Bank', sector: 'Banking' },
    { symbol: 'RELIANCE.NS', name: 'Reliance Industries', sector: 'Energy' },
    { symbol: 'TCS.NS', name: 'Tata Consultancy Services', sector: 'IT' },
    { symbol: 'GOLDBEES.NS', name: 'Nippon India Gold ETF', sector: 'Metals' },
    { symbol: 'SILVERBEES.NS', name: 'Nippon India Silver ETF', sector: 'Metals' },
    { symbol: 'BTC', name: 'Bitcoin', sector: 'Crypto' },
    { symbol: 'ETH', name: 'Ethereum', sector: 'Crypto' },
    { symbol: 'NIFTYIndexMF', name: 'UTI Nifty 50 Index Fund', sector: 'Diversified' },
];
