'use client';

import { useTheme, useMaxHeight, useWidgetSDK } from '@nitrostack/widgets';
import { ShieldAlert, ExternalLink, Tag } from 'lucide-react';

export const dynamic = 'force-dynamic';

interface Alert {
    id: string;
    title: string;
    source: 'SEBI' | 'RBI' | 'Ministry of Finance';
    effective_date: string;
    affected_exposure: string[];
    relevance: 'high' | 'medium' | 'low';
    reason: string;
}

interface WidgetData {
    matched_against_sectors: string[];
    total_returned: number;
    alerts: Alert[];
}

function relColor(rel: string): string {
    if (rel === 'high') return '#ef4444';
    if (rel === 'medium') return '#f59e0b';
    return '#94a3b8';
}

function relBg(rel: string, isDark: boolean): string {
    if (rel === 'high') return isDark ? '#1c0a0a' : '#fef2f2';
    if (rel === 'medium') return isDark ? '#1a1506' : '#fffbeb';
    return isDark ? '#1a1a1a' : '#f9fafb';
}

function relBorder(rel: string, isDark: boolean): string {
    if (rel === 'high') return isDark ? '#44403c' : '#fca5a5';
    if (rel === 'medium') return isDark ? '#44403c' : '#fde68a';
    return isDark ? '#333' : '#e5e7eb';
}

function sourceLabel(src: string): string {
    switch (src) {
        case 'SEBI': return '🏷️ SEBI';
        case 'RBI': return '🏦 RBI';
        case 'Ministry of Finance': return '🏛️ MoF';
        default: return src;
    }
}

export default function RegulatoryWidget() {
    const theme = useTheme();
    const maxHeight = useMaxHeight();
    const isDark = theme === 'dark';
    const { isReady, getToolOutput } = useWidgetSDK();
    const data = getToolOutput<WidgetData>();

    if (!data) {
        return (
            <div style={{ padding: 40, textAlign: 'center', color: isDark ? '#fff' : '#000' }}>
                Loading regulatory alerts...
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
                            <ShieldAlert size={20} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                            Regulatory Alerts
                        </h1>
                        <p style={{ margin: '4px 0 0', fontSize: 12, color: isDark ? '#999' : '#666' }}>
                            {data.total_returned} alert{data.total_returned !== 1 ? 's' : ''} matched to your sectors
                        </p>
                    </div>
                </div>
                {/* Sector tags */}
                {data.matched_against_sectors?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                        {data.matched_against_sectors.map(s => (
                            <span key={s} style={{
                                background: isDark ? '#333' : '#fef2f2',
                                color: isDark ? '#ccc' : '#991b1b',
                                padding: '3px 10px', borderRadius: 12,
                                fontSize: 11, fontWeight: 500,
                                display: 'flex', alignItems: 'center', gap: 4,
                            }}>
                                <Tag size={10} />
                                {s}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            <div style={{ padding: '16px 20px' }}>
                {data.alerts.map((a, i) => (
                    <div key={a.id} style={{
                        background: relBg(a.relevance, isDark),
                        border: `1px solid ${relBorder(a.relevance, isDark)}`,
                        borderRadius: 10,
                        padding: '14px 16px',
                        marginBottom: i < data.alerts.length - 1 ? 10 : 0,
                    }}>
                        {/* Row 1: source + relevance badge + date */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                            <span style={{
                                padding: '3px 10px', borderRadius: 12,
                                background: isDark ? '#333' : '#f3f4f6',
                                color: isDark ? '#ccc' : '#333',
                                fontSize: 11, fontWeight: 600,
                            }}>
                                {sourceLabel(a.source)}
                            </span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{
                                    padding: '3px 10px', borderRadius: 12,
                                    background: relColor(a.relevance),
                                    color: '#fff',
                                    fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
                                }}>
                                    {a.relevance}
                                </span>
                                <span style={{ fontSize: 11, color: isDark ? '#666' : '#999' }}>
                                    {a.effective_date}
                                </span>
                            </div>
                        </div>

                        {/* Title */}
                        <div style={{ fontSize: 15, fontWeight: 600, color: isDark ? '#fff' : '#111', lineHeight: 1.4, marginBottom: 8 }}>
                            {a.title}
                        </div>

                        {/* Reason */}
                        <div style={{
                            display: 'flex', alignItems: 'flex-start', gap: 6,
                            fontSize: 12, color: relColor(a.relevance), fontStyle: 'italic',
                            marginBottom: 8,
                        }}>
                            <span style={{ marginTop: 2, flexShrink: 0 }}>→</span>
                            {a.reason}
                        </div>

                        {/* Affected exposures */}
                        {a.affected_exposure?.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                {a.affected_exposure.map(exp => (
                                    <span key={exp} style={{
                                        background: isDark ? '#1e0a0a' : '#fee2e2',
                                        color: isDark ? '#fca5a5' : '#b91c1c',
                                        padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                                    }}>
                                        {exp}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                ))}

                {data.alerts.length === 0 && (
                    <div style={{
                        textAlign: 'center', padding: 40,
                        background: isDark ? '#052e16' : '#f0fdf4',
                        border: `1px solid ${isDark ? '#166534' : '#86efac'}`,
                        borderRadius: 10,
                        color: '#10b981', fontSize: 14,
                    }}>
                        ✅ No regulatory alerts for your current sector exposures.
                    </div>
                )}
            </div>

            {/* Footer */}
            <div style={{
                padding: '16px 20px', textAlign: 'center', fontSize: 11,
                color: isDark ? '#666' : '#999',
                borderTop: `1px solid ${isDark ? '#333' : '#e5e7eb'}`,
            }}>
                SEBI / RBI / MoF curated pack &bull; PortfolioPulse MCP
            </div>
        </div>
    );
}
