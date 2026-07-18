'use client';

import { useTheme, useMaxHeight, useWidgetSDK } from '@nitrostack/widgets';
import { Scale, ArrowDown, ArrowRight, Info } from 'lucide-react';

export const dynamic = 'force-dynamic';

interface WidgetData {
    investor_id: string;
    risk_profile: string;
    risk_level: 'low' | 'medium' | 'high';
    suggestions: string[];
    disclaimer: string;
}

function riskLevelColor(level: string): string {
    if (level === 'low') return '#10b981';
    if (level === 'medium') return '#f59e0b';
    return '#ef4444';
}

const SUGGESTION_ICONS = [
    <ArrowDown key="down" size={16} />,
    <ArrowRight key="right" size={16} />,
    <Scale key="scale" size={16} />,
];

export default function RebalanceWidget() {
    const theme = useTheme();
    const maxHeight = useMaxHeight();
    const isDark = theme === 'dark';
    const { isReady, getToolOutput } = useWidgetSDK();
    const data = getToolOutput<WidgetData>();

    if (!data) {
        return (
            <div style={{ padding: 40, textAlign: 'center', color: isDark ? '#fff' : '#000' }}>
                Loading rebalance suggestions...
            </div>
        );
    }

    const color = riskLevelColor(data.risk_level);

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
                            <Scale size={20} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                            Rebalance Suggestions
                        </h1>
                        <p style={{ margin: '4px 0 0', fontSize: 12, color: isDark ? '#999' : '#666' }}>
                            {data.investor_id} &bull; {data.risk_profile.toUpperCase()}
                        </p>
                    </div>
                    <div style={{
                        padding: '4px 12px', borderRadius: 20,
                        background: color,
                        color: '#fff',
                        fontSize: 12, fontWeight: 700, textTransform: 'uppercase',
                    }}>
                        {data.risk_level} risk
                    </div>
                </div>
            </div>

            <div style={{ padding: '20px' }}>
                {/* Suggestions */}
                <h3 style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 600, color: isDark ? '#999' : '#666', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    {data.suggestions.length} Recommendation{data.suggestions.length !== 1 ? 's' : ''}
                </h3>

                {data.suggestions.map((s, i) => (
                    <div key={i} style={{
                        background: isDark ? '#1a1a1a' : '#fff',
                        border: `1px solid ${isDark ? '#333' : '#e5e7eb'}`,
                        borderRadius: 10,
                        padding: '16px',
                        marginBottom: i < data.suggestions.length - 1 ? 10 : 0,
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 12,
                    }}>
                        {/* Step number circle */}
                        <div style={{
                            width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                            background: '#3b82f6', color: '#fff',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 14, fontWeight: 700,
                        }}>
                            {i + 1}
                        </div>
                        <div style={{ flex: 1 }}>
                            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: isDark ? '#ddd' : '#333' }}>
                                {s}
                            </p>
                        </div>
                        <div style={{ flexShrink: 0, marginTop: 4, color: '#3b82f6' }}>
                            {SUGGESTION_ICONS[i % SUGGESTION_ICONS.length]}
                        </div>
                    </div>
                ))}

                {/* Disclaimer */}
                <div style={{
                    marginTop: 20,
                    padding: '12px 16px',
                    borderRadius: 10,
                    background: isDark ? '#1c1506' : '#fffbeb',
                    border: `1px solid ${isDark ? '#44403c' : '#fde68a'}`,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                }}>
                    <Info size={16} style={{ color: '#f59e0b', marginTop: 2, flexShrink: 0 }} />
                    <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: isDark ? '#fbbf24' : '#92400e' }}>
                        {data.disclaimer}
                    </p>
                </div>
            </div>

            {/* Footer */}
            <div style={{
                padding: '16px 20px', textAlign: 'center', fontSize: 11,
                color: isDark ? '#666' : '#999',
                borderTop: `1px solid ${isDark ? '#333' : '#e5e7eb'}`,
            }}>
                Educational guidance only &bull; PortfolioPulse MCP
            </div>
        </div>
    );
}
