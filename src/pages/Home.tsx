import { motion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import { Mic, PenSquare, TrendingUp, Award, Zap, ArrowRight, Target, Brain } from 'lucide-react'
import { useApp } from '../context/AppContext'

function StatCard({ label, value, icon: Icon, color }: { label: string; value: string; icon: any; color: string }) {
    return (
        <div className="glass-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
                width: '48px', height: '48px', borderRadius: '12px',
                background: `${color}20`,
                border: `1px solid ${color}40`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
            }}>
                <Icon size={22} color={color} />
            </div>
            <div>
                <div style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'Space Grotesk', color: 'white' }}>{value}</div>
                <div style={{ fontSize: '13px', color: '#64748b', fontWeight: 500 }}>{label}</div>
            </div>
        </div>
    )
}

function QuickStartCard({
    to, title, description, icon: Icon, gradient, tag
}: {
    to: string; title: string; description: string; icon: any; gradient: string; tag: string
}) {
    return (
        <NavLink to={to} style={{ textDecoration: 'none' }}>
            <motion.div
                whileHover={{ scale: 1.02, y: -4 }}
                whileTap={{ scale: 0.98 }}
                className="glass-card"
                style={{
                    padding: '28px',
                    cursor: 'pointer',
                    position: 'relative',
                    overflow: 'hidden',
                    transition: 'box-shadow 0.2s',
                }}
            >
                <div style={{
                    position: 'absolute', top: 0, right: 0,
                    width: '140px', height: '140px',
                    background: gradient,
                    borderRadius: '50%',
                    transform: 'translate(40px, -40px)',
                    opacity: 0.15,
                    filter: 'blur(20px)',
                }} />
                <div style={{
                    display: 'inline-flex', alignItems: 'center',
                    padding: '4px 12px', borderRadius: '20px',
                    background: 'rgba(255,255,255,0.07)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    fontSize: '11px', fontWeight: 600,
                    color: '#94a3b8', marginBottom: '16px',
                    letterSpacing: '0.05em', textTransform: 'uppercase',
                }}>
                    {tag}
                </div>
                <div style={{
                    width: '44px', height: '44px', borderRadius: '12px',
                    background: gradient,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    marginBottom: '16px',
                }}>
                    <Icon size={22} color="white" />
                </div>
                <h3 style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '20px', color: 'white', marginBottom: '8px' }}>
                    {title}
                </h3>
                <p style={{ color: '#64748b', fontSize: '14px', lineHeight: '1.5', marginBottom: '20px' }}>
                    {description}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#a78bfa', fontWeight: 600, fontSize: '14px' }}>
                    Start Practice <ArrowRight size={16} />
                </div>
            </motion.div>
        </NavLink>
    )
}

export default function Home() {
    const { history, apiKey } = useApp()

    const speakingEntries = history.filter(h => h.type === 'speaking')
    const writingEntries = history.filter(h => h.type === 'writing')
    const avgSpeaking = speakingEntries.length > 0
        ? Math.round(speakingEntries.reduce((s, h) => s + (h.score / h.maxScore) * 100, 0) / speakingEntries.length)
        : '--'
    const avgWriting = writingEntries.length > 0
        ? Math.round(writingEntries.reduce((s, h) => s + (h.score / h.maxScore) * 100, 0) / writingEntries.length)
        : '--'

    return (
        <div style={{ padding: '40px', maxWidth: '1100px' }}>
            {/* Hero */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                style={{ marginBottom: '40px' }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                    <div style={{
                        padding: '6px 14px', borderRadius: '20px',
                        background: 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(34,211,238,0.15))',
                        border: '1px solid rgba(139,92,246,0.3)',
                        fontSize: '12px', fontWeight: 600,
                        color: '#a78bfa', letterSpacing: '0.05em',
                    }}>
                        ✦ AI-POWERED TOEIC PRACTICE
                    </div>
                </div>
                <h1 style={{
                    fontSize: '42px',
                    fontFamily: 'Space Grotesk',
                    fontWeight: 800,
                    color: 'white',
                    lineHeight: 1.15,
                    marginBottom: '16px',
                }}>
                    Master TOEIC{' '}
                    <span className="gradient-text">Speaking & Writing</span>
                </h1>
                <p style={{ color: '#64748b', fontSize: '16px', maxWidth: '560px', lineHeight: 1.6 }}>
                    Luyện tập thông minh với AI Gemini. Nhận đánh giá chi tiết theo tiêu chí chấm điểm TOEIC chính thức — mọi lúc, mọi nơi.
                </p>

                {!apiKey && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        style={{
                            marginTop: '20px',
                            padding: '14px 18px',
                            borderRadius: '12px',
                            background: 'rgba(245,158,11,0.08)',
                            border: '1px solid rgba(245,158,11,0.25)',
                            display: 'flex', alignItems: 'center', gap: '12px',
                            maxWidth: '480px',
                        }}
                    >
                        <Zap size={18} color="#f59e0b" />
                        <span style={{ fontSize: '14px', color: '#fcd34d' }}>
                            Chưa có API Key.{' '}
                            <NavLink to="/settings" style={{ color: '#f59e0b', fontWeight: 600 }}>
                                Thêm Gemini API Key
                            </NavLink>
                            {' '}để bắt đầu.
                        </span>
                    </motion.div>
                )}
            </motion.div>

            {/* Stats */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 }}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '40px' }}
            >
                <StatCard label="Speaking Score Avg" value={avgSpeaking === '--' ? '—' : `${avgSpeaking}%`} icon={Mic} color="#8b5cf6" />
                <StatCard label="Writing Score Avg" value={avgWriting === '--' ? '—' : `${avgWriting}%`} icon={PenSquare} color="#22d3ee" />
                <StatCard label="Sessions Completed" value={history.length.toString()} icon={Award} color="#10b981" />
            </motion.div>

            {/* Quick start */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.2 }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                    <Target size={18} color="#a78bfa" />
                    <h2 style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '18px', color: 'white' }}>
                        Quick Start
                    </h2>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <QuickStartCard
                        to="/speaking"
                        title="Speaking Practice"
                        description="Luyện phát âm, trả lời câu hỏi, mô tả hình ảnh. AI chấm điểm theo 5 tiêu chí TOEIC."
                        icon={Mic}
                        gradient="linear-gradient(135deg, #8b5cf6, #6366f1)"
                        tag="Parts 1 – 4"
                    />
                    <QuickStartCard
                        to="/writing"
                        title="Writing Practice"
                        description="Luyện viết câu mô tả ảnh, viết email phản hồi. AI nhận xét ngữ pháp và từ vựng chi tiết."
                        icon={PenSquare}
                        gradient="linear-gradient(135deg, #22d3ee, #0891b2)"
                        tag="Parts 5 – 8"
                    />
                </div>
            </motion.div>

            {/* Recent Activity */}
            {history.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.3 }}
                    style={{ marginTop: '40px' }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <TrendingUp size={18} color="#a78bfa" />
                            <h2 style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '18px', color: 'white' }}>
                                Recent Activity
                            </h2>
                        </div>
                        <NavLink to="/history" style={{ fontSize: '13px', color: '#a78bfa', textDecoration: 'none', fontWeight: 500 }}>
                            View all →
                        </NavLink>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {history.slice(0, 3).map((entry) => {
                            const pct = Math.round((entry.score / entry.maxScore) * 100)
                            const color = pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#ef4444'
                            return (
                                <div key={entry.id} className="glass-card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                                    <div style={{
                                        width: '40px', height: '40px', borderRadius: '10px',
                                        background: entry.type === 'speaking' ? 'rgba(139,92,246,0.15)' : 'rgba(34,211,238,0.1)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        {entry.type === 'speaking' ? <Mic size={18} color="#a78bfa" /> : <PenSquare size={18} color="#22d3ee" />}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 600, fontSize: '14px', color: 'white' }}>{entry.part}</div>
                                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                                            {new Date(entry.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    </div>
                                    <div style={{
                                        fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: '18px', color,
                                    }}>
                                        {pct}%
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </motion.div>
            )}

            {/* Tips */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.4 }}
                style={{
                    marginTop: '40px',
                    padding: '20px',
                    borderRadius: '16px',
                    background: 'linear-gradient(135deg, rgba(139,92,246,0.08), rgba(34,211,238,0.05))',
                    border: '1px solid rgba(139,92,246,0.15)',
                    display: 'flex', alignItems: 'flex-start', gap: '14px',
                }}
            >
                <Brain size={20} color="#a78bfa" style={{ marginTop: '2px', flexShrink: 0 }} />
                <div>
                    <div style={{ fontWeight: 600, color: '#c4b5fd', marginBottom: '6px', fontSize: '14px' }}>💡 Tips để đạt điểm cao</div>
                    <ul style={{ color: '#64748b', fontSize: '13px', lineHeight: 1.7, paddingLeft: '16px', margin: 0 }}>
                        <li>Nói rõ ràng, không quá nhanh hoặc quá chậm</li>
                        <li>Sử dụng từ nối (however, therefore, in addition) để tăng coherence</li>
                        <li>Với Writing: viết đủ ý, tránh lặp từ, kiểm tra grammar trước khi submit</li>
                    </ul>
                </div>
            </motion.div>
        </div>
    )
}
