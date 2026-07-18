'use client';

import { useTheme, useMaxHeight, useWidgetSDK } from '@nitrostack/widgets';
import { Newspaper, ExternalLink, Tag } from 'lucide-react';

export const dynamic = 'force-dynamic';

interface Article {
    id: string;
    title: string;
    summary: string;
    source: string;
    url: string;
    published_at: string;
    relevance: 'high' | 'medium' | 'low';
    relevance_score: number;
    linked_holdings: string[];
    reason: string;
}

interface WidgetData {
    matched_against: { symbols: string[]; sectors: string[] };
    total_returned: number;
    articles: Article[];
}

function relColor(rel: string): string {
    if (rel === 'high') return '#10b981';
    if (rel === 'medium') return '#f59e0b';
    return '#94a3b8';
}

function relBg(rel: string, isDark: boolean): string {
    if (rel === 'high') return isDark ? '#052e16' : '#f0fdf4';
    if (rel === 'medium') return isDark ? '#1a1506' : '#fffbeb';
    return isDark ? '#1a1a1a' : '#f9fafb';
}

function relBorder(rel: string, isDark: boolean): string {
    if (rel === 'high') return isDark ? '#166534' : '#86efac';
    if (rel === 'medium') return isDark ? '#44403c' : '#fde68a';
    return isDark ? '#333' : '#e5e7eb';
}

function timeAgo(iso: string): string {
    const diff = Date.now() - new Date(iso).getTime();
    const hrs = Math.floor(diff / 3600000);
    const days = Math.floor(hrs / 24);
    if (days > 0) return `${days}d ago`;
    if (hrs > 0) return `${hrs}h ago`;
    const mins = Math.floor(diff / 60000);
    return `${mins}m ago`;
}

export default function NewsFeedWidget() {
    const theme = useTheme();
    const maxHeight = useMaxHeight();
    const isDark = theme === 'dark';
    const { isReady, getToolOutput, openExternal } = useWidgetSDK();
    const data = getToolOutput<WidgetData>();

    if (!data) {
        return (
            <div style={{ padding: 40, textAlign: 'center', color: isDark ? '#fff' : '#000' }}>
                Loading relevant news...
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
                            <Newspaper size={20} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                            Relevant News
                        </h1>
                        <p style={{ margin: '4px 0 0', fontSize: 12, color: isDark ? '#999' : '#666' }}>
                            {data.total_returned} articles matched to your portfolio
                        </p>
                    </div>
                </div>
                {/* Sector tags */}
                {data.matched_against?.sectors?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                        {data.matched_against.sectors.map(s => (
                            <span key={s} style={{
                                background: isDark ? '#333' : '#eef2ff',
                                color: isDark ? '#ccc' : '#4338ca',
                                padding: '3px 10px',
                                borderRadius: 12,
                                fontSize: 11,
                                fontWeight: 500,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 4,
                            }}>
                                <Tag size={10} />
                                {s}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {/* Articles */}
            <div style={{ padding: '16px 20px' }}>
                {data.articles.map((a, i) => (
                    <div key={a.id} style={{
                        background: relBg(a.relevance, isDark),
                        border: `1px solid ${relBorder(a.relevance, isDark)}`,
                        borderRadius: 10,
                        padding: '14px 16px',
                        marginBottom: i < data.articles.length - 1 ? 10 : 0,
                    }}>
                        {/* Relevance badge + time */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                            <div style={{
                                display: 'inline-flex', alignItems: 'center', gap: 6,
                                padding: '3px 10px', borderRadius: 12,
                                background: relColor(a.relevance),
                                color: '#fff',
                                fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5,
                            }}>
                                {a.relevance}
                            </div>
                            <span style={{ fontSize: 11, color: isDark ? '#666' : '#999' }}>
                                {timeAgo(a.published_at)}
                            </span>
                        </div>

                        {/* Title */}
                        <div style={{ fontSize: 15, fontWeight: 600, color: isDark ? '#fff' : '#111', lineHeight: 1.4, marginBottom: 6 }}>
                            {a.title}
                        </div>

                        {/* Summary */}
                        <p style={{ margin: '0 0 8px', fontSize: 13, color: isDark ? '#bbb' : '#555', lineHeight: 1.5 }}>
                            {a.summary}
                        </p>

                        {/* Reason */}
                        <div style={{
                            display: 'flex', alignItems: 'flex-start', gap: 6,
                            fontSize: 12, color: relColor(a.relevance), fontStyle: 'italic',
                            marginBottom: a.linked_holdings.length > 0 ? 8 : 0,
                        }}>
                            <span style={{ marginTop: 2, flexShrink: 0 }}>→</span>
                            {a.reason}
                        </div>

                        {/* Linked holdings */}
                        {a.linked_holdings.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                                {a.linked_holdings.map(sym => (
                                    <span key={sym} style={{
                                        background: isDark ? '#1e3a5f' : '#dbeafe',
                                        color: isDark ? '#93c5fd' : '#1d4ed8',
                                        padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600,
                                    }}>
                                        {sym}
                                    </span>
                                ))}
                            </div>
                        )}

                        {/* Source + link */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: `1px solid ${isDark ? '#333' : '#eee'}` }}>
                            <span style={{ fontSize: 12, color: isDark ? '#999' : '#666' }}>
                                {a.source}
                            </span>
                            {a.url && (
                                <button
                                    onClick={() => openExternal(a.url)}
                                    style={{
                                        background: 'none', border: 'none',
                                        color: isDark ? '#60a5fa' : '#2563eb',
                                        fontSize: 12, cursor: 'pointer',
                                        display: 'flex', alignItems: 'center', gap: 4,
                                        padding: 0,
                                    }}
                                >
                                    Read <ExternalLink size={12} />
                                </button>
                            )}
                        </div>
                    </div>
                ))}

                {data.articles.length === 0 && (
                    <div style={{ textAlign: 'center', padding: 40, color: isDark ? '#666' : '#999', fontSize: 14 }}>
                        No relevant news found for your holdings.
                    </div>
                )}
            </div>

            {/* Footer */}
            <div style={{
                padding: '16px 20px', textAlign: 'center', fontSize: 11,
                color: isDark ? '#666' : '#999',
                borderTop: `1px solid ${isDark ? '#333' : '#e5e7eb'}`,
            }}>
                Filtered for your portfolio &bull; PortfolioPulse MCP
            </div>
        </div>
    );
}
