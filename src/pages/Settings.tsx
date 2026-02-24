import { useState } from 'react'
import { motion } from 'framer-motion'
import { Key, Eye, EyeOff, CheckCircle, ExternalLink, Trash2, Info, Shield } from 'lucide-react'
import { useApp } from '../context/AppContext'

export default function Settings() {
    const { apiKey, setApiKey, clearHistory, history } = useApp()
    const [inputKey, setInputKey] = useState(apiKey)
    const [showKey, setShowKey] = useState(false)
    const [saved, setSaved] = useState(false)

    const handleSave = () => {
        setApiKey(inputKey.trim())
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
    }

    const handleClear = () => {
        if (confirm('Xóa toàn bộ lịch sử luyện tập? Không thể hoàn tác.')) {
            clearHistory()
        }
    }

    return (
        <div style={{ padding: '40px', maxWidth: '680px' }}>
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: '32px' }}>
                <div className="part-tag part-tag-purple" style={{ marginBottom: '12px' }}>Configuration</div>
                <h1 style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '32px', color: 'white', marginBottom: '8px' }}>
                    Settings
                </h1>
                <p style={{ color: '#64748b', fontSize: '15px' }}>Cấu hình API Key và tùy chọn ứng dụng.</p>
            </motion.div>

            {/* API Key section */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                <div className="glass-card" style={{ padding: '28px', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                        <div style={{
                            width: '40px', height: '40px', borderRadius: '10px',
                            background: 'rgba(139,92,246,0.12)',
                            border: '1px solid rgba(139,92,246,0.25)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            <Key size={18} color="#a78bfa" />
                        </div>
                        <div>
                            <div style={{ fontWeight: 700, color: 'white', fontSize: '15px' }}>Gemini API Key</div>
                            <div style={{ fontSize: '13px', color: '#64748b' }}>Miễn phí tại Google AI Studio</div>
                        </div>
                    </div>

                    <div style={{ position: 'relative', marginBottom: '12px' }}>
                        <input
                            type={showKey ? 'text' : 'password'}
                            value={inputKey}
                            onChange={e => setInputKey(e.target.value)}
                            placeholder="AIzaSy..."
                            className="toeic-input"
                            style={{ width: '100%', paddingRight: '44px', fontSize: '14px' }}
                        />
                        <button
                            onClick={() => setShowKey(!showKey)}
                            style={{
                                position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                                background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: '4px',
                            }}
                        >
                            {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <button
                            className="btn-primary"
                            onClick={handleSave}
                            style={{ fontSize: '14px' }}
                        >
                            {saved ? (
                                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <CheckCircle size={15} /> Đã lưu!
                                </span>
                            ) : 'Lưu API Key'}
                        </button>
                        <a
                            href="https://aistudio.google.com/app/apikey"
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: 'flex', alignItems: 'center', gap: '6px',
                                padding: '10px 16px', borderRadius: '10px',
                                background: 'rgba(255,255,255,0.04)',
                                border: '1px solid rgba(255,255,255,0.1)',
                                color: '#94a3b8', fontSize: '13px', fontWeight: 500,
                                textDecoration: 'none', transition: 'all 0.2s',
                            }}
                        >
                            <ExternalLink size={14} /> Lấy API Key miễn phí
                        </a>
                    </div>

                    <div style={{
                        marginTop: '16px', padding: '12px 14px',
                        borderRadius: '8px',
                        background: 'rgba(34,211,238,0.05)',
                        border: '1px solid rgba(34,211,238,0.15)',
                        display: 'flex', alignItems: 'flex-start', gap: '10px',
                    }}>
                        <Shield size={15} color="#22d3ee" style={{ marginTop: '2px', flexShrink: 0 }} />
                        <div style={{ fontSize: '12px', color: '#67e8f9', lineHeight: 1.6 }}>
                            API Key chỉ được lưu vào <strong>localStorage</strong> trên trình duyệt của bạn. Không gửi lên bất kỳ server nào khác ngoài Gemini API.
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* How to get API key */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                <div className="glass-card" style={{ padding: '24px', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                        <Info size={16} color="#f59e0b" />
                        <div style={{ fontWeight: 600, color: 'white', fontSize: '14px' }}>Cách lấy Gemini API Key (miễn phí)</div>
                    </div>
                    <ol style={{ color: '#64748b', fontSize: '13px', lineHeight: 2, paddingLeft: '20px', margin: 0 }}>
                        <li>Truy cập <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" style={{ color: '#a78bfa' }}>aistudio.google.com/app/apikey</a></li>
                        <li>Đăng nhập bằng tài khoản Google</li>
                        <li>Nhấn <strong style={{ color: '#e2e8f0' }}>"Create API key"</strong></li>
                        <li>Copy key và dán vào ô bên trên</li>
                        <li>Nhấn <strong style={{ color: '#e2e8f0' }}>"Lưu API Key"</strong></li>
                    </ol>
                </div>
            </motion.div>

            {/* Data management */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <div className="glass-card" style={{ padding: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{
                                width: '40px', height: '40px', borderRadius: '10px',
                                background: 'rgba(239,68,68,0.08)',
                                border: '1px solid rgba(239,68,68,0.2)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                                <Trash2 size={18} color="#f87171" />
                            </div>
                            <div>
                                <div style={{ fontWeight: 700, color: 'white', fontSize: '14px' }}>Xóa lịch sử luyện tập</div>
                                <div style={{ fontSize: '12px', color: '#64748b' }}>{history.length} phiên luyện tập</div>
                            </div>
                        </div>
                        <button
                            className="btn-danger"
                            onClick={handleClear}
                            disabled={history.length === 0}
                            style={{ fontSize: '13px', opacity: history.length === 0 ? 0.4 : 1 }}
                        >
                            Xóa tất cả
                        </button>
                    </div>
                </div>
            </motion.div>

            {/* App info */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                <div style={{ marginTop: '24px', textAlign: 'center' }}>
                    <div style={{ fontSize: '12px', color: '#334155' }}>TOEIC AI Practice · Powered by Gemini 2.0 Flash</div>
                    <div style={{ fontSize: '11px', color: '#1e293b', marginTop: '4px' }}>Built with React + Vite + Framer Motion</div>
                </div>
            </motion.div>
        </div>
    )
}
