'use client';

import { useTheme, useMaxHeight, useWidgetSDK } from '@nitrostack/widgets';
import { TrendingUp, TrendingDown, IndianRupee, BarChart3, AlertTriangle } from 'lucide-react';

export const dynamic = 'force-dynamic';

interface TopHolding {
    symbol: string;
    display_symbol: string;
    company_name: string;
    weight: number;
    market_value: number;
    unrealized_pl_pct: number;
}

interface SectorAlloc {
    sector: string;
    percent: number;
}

interface AssetClassAlloc {
    asset_class: string;
    label: string;
    color: string;
    percent: number;
}

interface WidgetData {
    investor_id: string;
    risk_profile: string;
    currency: string;
    total_value: number;
    total_cost: number;
    unrealized_pl: number;
    pl_percent: number;
    equity_percent: number;
    top_holdings: TopHolding[];
    sector_allocation: SectorAlloc[];
    asset_class_allocation?: AssetClassAlloc[];
    price_sources?: Record<string, number>;
    alerts: string[];
}

function fmt(n: number) {
    return n.toLocaleString('en-IN');
}

export default function PortfolioDashboardWidget() {
    const theme = useTheme();
    const maxHeight = useMaxHeight();
    const isDark = theme === 'dark';
    const { isReady, getToolOutput, callTool } = useWidgetSDK();
    const data = getToolOutput<WidgetData>();

    if (!data) {
        return (
            <div style={{ padding: 40, textAlign: 'center', color: isDark ? '#fff' : '#000' }}>
                Loading portfolio...
            </div>
        );
    }

    const plPositive = data.unrealized_pl >= 0;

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
                            📊 Portfolio Summary
                        </h1>
                        <p style={{ margin: '4px 0 0', fontSize: 12, color: isDark ? '#999' : '#666' }}>
                            {data.risk_profile.toUpperCase()} investor &bull; {data.currency}
                        </p>
                    </div>
                    <div style={{
                        textAlign: 'right',
                    }}>
                        <div style={{ fontSize: 24, fontWeight: 700, color: isDark ? '#fff' : '#111' }}>
                            <IndianRupee size={18} style={{ verticalAlign: 'middle' }} />
                            {fmt(data.total_value)}
                        </div>
                        <div style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4,
                            color: plPositive ? '#10b981' : '#ef4444', fontSize: 14, fontWeight: 600,
                        }}>
                            {plPositive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                            {plPositive ? '+' : ''}{data.pl_percent}%
                            <span style={{ color: isDark ? '#999' : '#666', fontWeight: 400, fontSize: 12 }}>
                                ({plPositive ? '+' : ''}₹{fmt(data.unrealized_pl)})
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div style={{ padding: '16px 20px' }}>
                {/* Alerts */}
                {data.alerts.length > 0 && (
                    <div style={{
                        background: isDark ? '#1c1917' : '#fef3c7',
                        border: `1px solid ${isDark ? '#44403c' : '#fbbf24'}`,
                        borderRadius: 10,
                        padding: '12px 16px',
                        marginBottom: 16,
                    }}>
                        {data.alerts.map((a, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: isDark ? '#fbbf24' : '#92400e', marginBottom: i < data.alerts.length - 1 ? 6 : 0 }}>
                                <AlertTriangle size={14} />
                                {a}
                            </div>
                        ))}
                    </div>
                )}

                {/* Sector Allocation */}
                <div style={{ marginBottom: 20 }}>
                    <h3 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 600, color: isDark ? '#999' : '#666', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        Sector Allocation
                    </h3>
                    <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2 }}>
                        {data.sector_allocation.map((s, i) => {
                            const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];
                            return (
                                <div
                                    key={s.sector}
                                    title={`${s.sector}: ${s.percent}%`}
                                    style={{
                                        width: `${s.percent}%`,
                                        background: colors[i % colors.length],
                                        borderRadius: 4,
                                        minWidth: 4,
                                    }}
                                />
                            );
                        })}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px', marginTop: 8 }}>
                        {data.sector_allocation.map((s, i) => {
                            const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];
                            return (
                                <div key={s.sector} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                                    <div style={{ width: 8, height: 8, borderRadius: 2, background: colors[i % colors.length] }} />
                                    <span style={{ color: isDark ? '#ccc' : '#333' }}>{s.sector}</span>
                                    <span style={{ color: isDark ? '#999' : '#666', fontWeight: 600 }}>{s.percent}%</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Top Holdings */}
                <div>
                    <h3 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 600, color: isDark ? '#999' : '#666', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        <BarChart3 size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        Top Holdings
                    </h3>
                    {data.top_holdings.map((h) => (
                        <div key={h.symbol} style={{
                            background: isDark ? '#1a1a1a' : '#fff',
                            border: `1px solid ${isDark ? '#333' : '#e5e7eb'}`,
                            borderRadius: 10,
                            padding: '12px 16px',
                            marginBottom: 8,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                        }}>
                            <div>
                                <div style={{ fontSize: 15, fontWeight: 600, color: isDark ? '#fff' : '#111' }}>
                                    {h.display_symbol}
                                </div>
                                <div style={{ fontSize: 12, color: isDark ? '#999' : '#666' }}>
                                    {h.company_name}
                                </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: 14, fontWeight: 600, color: isDark ? '#fff' : '#111' }}>
                                    {h.weight}%
                                </div>
                                <div style={{
                                    fontSize: 12, fontWeight: 600,
                                    color: h.unrealized_pl_pct >= 0 ? '#10b981' : '#ef4444',
                                }}>
                                    {h.unrealized_pl_pct >= 0 ? '+' : ''}{h.unrealized_pl_pct}%
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Footer */}
            <div style={{
                padding: '16px 20px', textAlign: 'center', fontSize: 11,
                color: isDark ? '#666' : '#999',
                borderTop: `1px solid ${isDark ? '#333' : '#e5e7eb'}`,
            }}>
                PortfolioPulse MCP &bull; Powered by NitroStack
            </div>
        </div>
    );
}
