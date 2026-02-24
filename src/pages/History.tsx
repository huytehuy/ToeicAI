import { motion } from 'framer-motion'
import { Mic, PenSquare, Trash2, TrendingUp, Award } from 'lucide-react'
import { useApp } from '../context/AppContext'

function ScoreBar({ label, score, max, color }: { label: string; score: number; max: number; color: string }) {
    const pct = Math.round((score / max) * 100)
    return (
        <div style={{ marginBottom: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontSize: '12px', color: '#64748b' }}>{label}</span>
                <span style={{ fontSize: '12px', color, fontWeight: 600 }}>{score}/{max}</span>
            </div>
            <div style={{ height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    style={{ height: '100%', background: color, borderRadius: '3px' }}
                />
            </div>
        </div>
    )
}

export default function History() {
    const { history, clearHistory } = useApp()

    const speaking = history.filter(h => h.type === 'speaking')
    const writing = history.filter(h => h.type === 'writing')

    const avgPct = (entries: typeof history) =>
        entries.length
            ? Math.round(entries.reduce((s, h) => s + (h.score / h.maxScore) * 100, 0) / entries.length)
            : 0

    const getScoreColor = (pct: number) =>
        pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : pct >= 40 ? '#f97316' : '#ef4444'

    const getScoreLabel = (pct: number) =>
        pct >= 80 ? 'Excellent' : pct >= 60 ? 'Good' : pct >= 40 ? 'Fair' : 'Needs Work'

    return (
        <div style={{ padding: '40px', maxWidth: '900px' }}>
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: '32px' }}>
                <div className="part-tag part-tag-pink" style={{ marginBottom: '12px' }}>Progress</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h1 style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '32px', color: 'white', marginBottom: '8px' }}>
                            Practice History
                        </h1>
                        <p style={{ color: '#64748b', fontSize: '15px' }}>Theo dõi tiến độ luyện tập của bạn.</p>
                    </div>
                    {history.length > 0 && (
                        <button
                            className="btn-secondary"
                            onClick={clearHistory}
                            style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}
                        >
                            <Trash2 size={14} /> Xóa lịch sử
                        </button>
                    )}
                </div>
            </motion.div>

            {history.length === 0 ? (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{
                        textAlign: 'center', padding: '80px 40px',
                        borderRadius: '16px',
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px dashed rgba(255,255,255,0.08)',
                    }}
                >
                    <TrendingUp size={48} color="#334155" style={{ marginBottom: '16px' }} />
                    <div style={{ color: '#475569', fontSize: '16px', fontWeight: 600 }}>Chưa có lịch sử luyện tập</div>
                    <div style={{ color: '#334155', fontSize: '14px', marginTop: '8px' }}>Hoàn thành một bài Speaking hoặc Writing để xem kết quả ở đây.</div>
                </motion.div>
            ) : (
                <>
                    {/* Summary cards */}
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '32px' }}
                    >
                        <div className="glass-card" style={{ padding: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                                <Award size={18} color="#a78bfa" />
                                <span style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>Total Sessions</span>
                            </div>
                            <div style={{ fontSize: '36px', fontFamily: 'Space Grotesk', fontWeight: 800, color: 'white' }}>
                                {history.length}
                            </div>
                        </div>
                        <div className="glass-card" style={{ padding: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                                <Mic size={18} color="#8b5cf6" />
                                <span style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>Avg Speaking</span>
                            </div>
                            <div style={{ fontSize: '36px', fontFamily: 'Space Grotesk', fontWeight: 800, color: getScoreColor(avgPct(speaking)) }}>
                                {speaking.length ? `${avgPct(speaking)}%` : '—'}
                            </div>
                        </div>
                        <div className="glass-card" style={{ padding: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                                <PenSquare size={18} color="#22d3ee" />
                                <span style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>Avg Writing</span>
                            </div>
                            <div style={{ fontSize: '36px', fontFamily: 'Space Grotesk', fontWeight: 800, color: getScoreColor(avgPct(writing)) }}>
                                {writing.length ? `${avgPct(writing)}%` : '—'}
                            </div>
                        </div>
                    </motion.div>

                    {/* History list */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {history.map((entry, idx) => {
                            const pct = Math.round((entry.score / entry.maxScore) * 100)
                            const color = getScoreColor(pct)
                            const label = getScoreLabel(pct)
                            return (
                                <motion.div
                                    key={entry.id}
                                    initial={{ opacity: 0, x: -16 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: Math.min(idx * 0.05, 0.5) }}
                                    className="glass-card"
                                    style={{ padding: '20px' }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                                        <div style={{
                                            width: '44px', height: '44px', borderRadius: '12px',
                                            background: entry.type === 'speaking' ? 'rgba(139,92,246,0.12)' : 'rgba(34,211,238,0.08)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            flexShrink: 0,
                                        }}>
                                            {entry.type === 'speaking' ? <Mic size={20} color="#a78bfa" /> : <PenSquare size={20} color="#22d3ee" />}
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                                <div>
                                                    <div style={{ fontWeight: 700, fontSize: '15px', color: 'white' }}>{entry.part}</div>
                                                    <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>
                                                        {new Date(entry.date).toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                    </div>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <div style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '24px', color }}>
                                                        {pct}%
                                                    </div>
                                                    <div style={{ fontSize: '11px', color, fontWeight: 600 }}>{label}</div>
                                                </div>
                                            </div>
                                            <ScoreBar label="Score" score={entry.score} max={entry.maxScore} color={color} />
                                            {entry.feedback && (
                                                <div style={{
                                                    marginTop: '10px',
                                                    padding: '10px 14px',
                                                    borderRadius: '8px',
                                                    background: 'rgba(255,255,255,0.03)',
                                                    border: '1px solid rgba(255,255,255,0.06)',
                                                    fontSize: '13px',
                                                    color: '#64748b',
                                                    lineHeight: 1.6,
                                                }}>
                                                    {entry.feedback}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            )
                        })}
                    </div>
                </>
            )}
        </div>
    )
}
