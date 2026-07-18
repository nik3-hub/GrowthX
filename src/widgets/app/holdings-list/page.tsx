'use client';

import { useTheme, useMaxHeight, useWidgetSDK } from '@nitrostack/widgets';
import { Briefcase, Target, Layers } from 'lucide-react';

export const dynamic = 'force-dynamic';

interface Holding {
    symbol: string;
    display_symbol?: string;
    company_name: string;
    asset_type?: string;
    quantity: number;
    avg_buy_price: number;
    sector: string;
}

interface WidgetData {
    investor_id: string;
    risk_profile: string;
    investment_goal?: string;
    preferred_sectors?: string[];
    source?: string;
    holdings: Holding[];
}

function fmt(n: number) {
    return n.toLocaleString('en-IN');
}

function assetColor(asset?: string): string {
    switch (asset) {
        case 'equity': return '#3b82f6';
        case 'etf': return '#8b5cf6';
        case 'mutual_fund': return '#06b6d4';
        case 'bond': return '#10b981';
        case 'cash': return '#f59e0b';
        case 'commodity': return '#ef4444';
        default: return '#3b82f6';
    }
}

export default function HoldingsListWidget() {
    const theme = useTheme();
    const maxHeight = useMaxHeight();
    const isDark = theme === 'dark';
    const { isReady, getToolOutput } = useWidgetSDK();
    const data = getToolOutput<WidgetData>();

    if (!data) {
        return (
            <div style={{ padding: 40, textAlign: 'center', color: isDark ? '#fff' : '#000' }}>
                Loading portfolio holdings...
            </div>
        );
    }

    return (
        <div style={{
            background: isDark ? '#0a0a0a' : '#f9fafb',
            minHeight: 400,
            maxHeight: maxHeight || 700,
            overflow: 'auto',
        }}>
            {/* Header */}
            <div style={{
                background: isDark ? '#1a1a1a' : '#ffffff',
                borderBottom: `1px solid ${isDark ? '#333' : '#e5e7eb'}`,
                padding: '16px 20px',
                position: 'sticky', top: 0, zIndex: 10,
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: isDark ? '#fff' : '#111' }}>
                            <Briefcase size={20} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                            Portfolio Holdings
                        </h1>
                        <p style={{ margin: '4px 0 0', fontSize: 12, color: isDark ? '#999' : '#666' }}>
                            {data.investor_id}
                        </p>
                    </div>
                    <div style={{
                        padding: '4px 12px',
                        borderRadius: 20,
                        background: isDark ? '#333' : '#eef2ff',
                        color: isDark ? '#ccc' : '#4338ca',
                        fontSize: 12, fontWeight: 600, textTransform: 'uppercase',
                    }}>
                        {data.risk_profile}
                    </div>
                </div>
            </div>

            <div style={{ padding: '16px 20px' }}>
                {/* Profile meta */}
                {(data.investment_goal || data.preferred_sectors?.length || data.source) && (
                    <div style={{
                        background: isDark ? '#1a1a1a' : '#fff',
                        border: `1px solid ${isDark ? '#333' : '#e5e7eb'}`,
                        borderRadius: 10,
                        padding: '14px 16px',
                        marginBottom: 16,
                    }}>
                        {data.investment_goal && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: isDark ? '#ddd' : '#333', marginBottom: 8 }}>
                                <Target size={15} style={{ color: '#3b82f6', flexShrink: 0 }} />
                                <span style={{ color: isDark ? '#999' : '#666' }}>Goal:</span>
                                <span style={{ fontWeight: 600 }}>{data.investment_goal.replace(/_/g, ' ')}</span>
                            </div>
                        )}
                        {data.preferred_sectors && data.preferred_sectors.length > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: data.source ? 8 : 0 }}>
                                <Layers size={15} style={{ color: '#8b5cf6', flexShrink: 0 }} />
                                <span style={{ fontSize: 13, color: isDark ? '#999' : '#666' }}>Preferred:</span>
                                {data.preferred_sectors.map(s => (
                                    <span key={s} style={{
                                        background: isDark ? '#333' : '#f3e8ff',
                                        color: isDark ? '#ccc' : '#6b21a8',
                                        padding: '2px 10px', borderRadius: 10, fontSize: 11, fontWeight: 500,
                                    }}>{s}</span>
                                ))}
                            </div>
                        )}
                        {data.source && (
                            <div style={{ fontSize: 11, color: isDark ? '#666' : '#999', fontStyle: 'italic' }}>
                                Ingested from: {data.source}
                            </div>
                        )}
                    </div>
                )}

                {/* Holdings */}
                <h3 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 600, color: isDark ? '#999' : '#666', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    {data.holdings.length} Holding{data.holdings.length !== 1 ? 's' : ''}
                </h3>

                {data.holdings.map((h, i) => {
                    const asset = h.asset_type ?? 'equity';
                    const color = assetColor(asset);
                    return (
                        <div key={h.symbol} style={{
                            background: isDark ? '#1a1a1a' : '#fff',
                            border: `1px solid ${isDark ? '#333' : '#e5e7eb'}`,
                            borderRadius: 10,
                            padding: '14px 16px',
                            marginBottom: i < data.holdings.length - 1 ? 8 : 0,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 14,
                        }}>
                            {/* Asset-type color stripe */}
                            <div style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, background: color, flexShrink: 0 }} />

                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                                    <span style={{ fontSize: 16, fontWeight: 700, color: isDark ? '#fff' : '#111' }}>
                                        {h.display_symbol ?? h.symbol}
                                    </span>
                                    <span style={{
                                        padding: '1px 8px', borderRadius: 8,
                                        background: color + '22', color: color,
                                        fontSize: 10, fontWeight: 600, textTransform: 'uppercase',
                                    }}>
                                        {asset}
                                    </span>
                                </div>
                                <div style={{ fontSize: 12, color: isDark ? '#999' : '#666', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {h.company_name}
                                </div>
                            </div>

                            <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                <div style={{ fontSize: 14, fontWeight: 600, color: isDark ? '#fff' : '#111' }}>
                                    {h.quantity} <span style={{ fontSize: 11, color: isDark ? '#999' : '#666', fontWeight: 400 }}>qty</span>
                                </div>
                                <div style={{ fontSize: 12, color: isDark ? '#ccc' : '#555' }}>
                                    avg ₹{fmt(h.avg_buy_price)}
                                </div>
                            </div>

                            {/* Sector tag */}
                            <div style={{
                                padding: '4px 10px', borderRadius: 10,
                                background: isDark ? '#333' : '#f3f4f6',
                                color: isDark ? '#ccc' : '#666',
                                fontSize: 11, fontWeight: 500, flexShrink: 0,
                            }}>
                                {h.sector}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Footer */}
            <div style={{
                padding: '16px 20px', textAlign: 'center', fontSize: 11,
                color: isDark ? '#666' : '#999',
                borderTop: `1px solid ${isDark ? '#333' : '#e5e7eb'}`,
            }}>
                Normalized holdings view &bull; PortfolioPulse MCP
            </div>
        </div>
    );
}
