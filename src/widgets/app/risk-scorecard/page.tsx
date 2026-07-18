'use client';

import { useTheme, useMaxHeight, useWidgetSDK, useWidgetState } from '@nitrostack/widgets';
import { Shield, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

export const dynamic = 'force-dynamic';

interface RiskFlag {
    code: string;
    severity: 'info' | 'warning' | 'critical';
    message: string;
}

interface WidgetData {
    risk_profile: string;
    score: number;
    risk_level: 'low' | 'medium' | 'high';
    risk_flags: RiskFlag[];
}

function scoreColor(score: number): string {
    if (score >= 75) return '#10b981';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
}

function scoreRing(score: number, size: number, isDark: boolean): React.CSSProperties {
    const color = scoreColor(score);
    const r = (size - 8) / 2;
    const c = 2 * Math.PI * r;
    const offset = c - (score / 100) * c;
    return {
        width: size,
        height: size,
        borderRadius: '50%',
        border: `6px solid ${isDark ? '#333' : '#e5e7eb'}`,
        borderTopColor: color,
        borderRightColor: score >= 25 ? color : undefined,
        borderBottomColor: score >= 50 ? color : undefined,
        borderLeftColor: score >= 75 ? color : undefined,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column' as const,
    };
}

function severityIcon(sev: string) {
    if (sev === 'critical') return <XCircle size={16} color="#ef4444" />;
    if (sev === 'warning') return <AlertTriangle size={16} color="#f59e0b" />;
    return <CheckCircle size={16} color="#3b82f6" />;
}

function severityBg(sev: string, isDark: boolean) {
    if (sev === 'critical') return isDark ? '#1c0a0a' : '#fef2f2';
    if (sev === 'warning') return isDark ? '#1a1506' : '#fffbeb';
    return isDark ? '#0a0f1a' : '#eff6ff';
}

function severityBorder(sev: string, isDark: boolean) {
    if (sev === 'critical') return isDark ? '#44403c' : '#fca5a5';
    if (sev === 'warning') return isDark ? '#44403c' : '#fde68a';
    return isDark ? '#333' : '#bfdbfe';
}

export default function RiskScorecardWidget() {
    const theme = useTheme();
    const maxHeight = useMaxHeight();
    const isDark = theme === 'dark';
    const { isReady, getToolOutput } = useWidgetSDK();
    const data = getToolOutput<WidgetData>();

    if (!data) {
        return (
            <div style={{ padding: 40, textAlign: 'center', color: isDark ? '#fff' : '#000' }}>
                Loading risk assessment...
            </div>
        );
    }

    const color = scoreColor(data.score);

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
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: isDark ? '#fff' : '#111' }}>
                    <Shield size={20} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                    Risk Check
                </h1>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: isDark ? '#999' : '#666' }}>
                    {data.risk_profile.toUpperCase()} profile assessment
                </p>
            </div>

            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                {/* Score Ring */}
                <div style={scoreRing(data.score, 140, isDark)}>
                    <span style={{ fontSize: 36, fontWeight: 800, color }}>{data.score}</span>
                    <span style={{ fontSize: 11, color: isDark ? '#999' : '#666', textTransform: 'uppercase' }}>out of 100</span>
                </div>

                {/* Risk Level Badge */}
                <div style={{
                    marginTop: 16,
                    padding: '6px 20px',
                    borderRadius: 20,
                    background: color,
                    color: '#fff',
                    fontSize: 14,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: 1,
                }}>
                    {data.risk_level} Risk
                </div>

                {/* Flags */}
                <div style={{ width: '100%', marginTop: 24 }}>
                    <h3 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 600, color: isDark ? '#999' : '#666', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        {data.risk_flags.length} Flag{data.risk_flags.length !== 1 ? 's' : ''} Detected
                    </h3>
                    {data.risk_flags.map((f, i) => (
                        <div key={f.code} style={{
                            background: severityBg(f.severity, isDark),
                            border: `1px solid ${severityBorder(f.severity, isDark)}`,
                            borderRadius: 10,
                            padding: '12px 16px',
                            marginBottom: i < data.risk_flags.length - 1 ? 8 : 0,
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 10,
                        }}>
                            <div style={{ marginTop: 2, flexShrink: 0 }}>{severityIcon(f.severity)}</div>
                            <div>
                                <div style={{ fontSize: 11, fontWeight: 600, color: isDark ? '#999' : '#666', textTransform: 'uppercase', marginBottom: 2 }}>
                                    {f.code.replace(/_/g, ' ')}
                                </div>
                                <div style={{ fontSize: 13, color: isDark ? '#ddd' : '#333', lineHeight: 1.5 }}>
                                    {f.message}
                                </div>
                            </div>
                        </div>
                    ))}

                    {data.risk_flags.length === 0 && (
                        <div style={{
                            background: isDark ? '#052e16' : '#f0fdf4',
                            border: `1px solid ${isDark ? '#166534' : '#86efac'}`,
                            borderRadius: 10,
                            padding: '16px',
                            textAlign: 'center',
                            color: '#10b981',
                            fontSize: 14,
                        }}>
                            ✅ No risk flags detected. Portfolio looks healthy.
                        </div>
                    )}
                </div>
            </div>

            {/* Footer */}
            <div style={{
                padding: '16px 20px', textAlign: 'center', fontSize: 11,
                color: isDark ? '#666' : '#999',
                borderTop: `1px solid ${isDark ? '#333' : '#e5e7eb'}`,
            }}>
                Transparent rule-based scoring &bull; PortfolioPulse MCP
            </div>
        </div>
    );
}
