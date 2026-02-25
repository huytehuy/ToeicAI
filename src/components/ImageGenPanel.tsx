import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RefreshCw, Sparkles, AlertCircle } from 'lucide-react'
import { generateImage } from '../services/imageGen'
import { useApp } from '../context/AppContext'

interface Props {
    defaultTopic?: string
    color?: string
    /** When true, hides the topic text input (topic comes from AI) */
    hideTopic?: boolean
    /** When this value changes (non-empty), auto-trigger image generation */
    triggerTopic?: string
    /** Pre-cached image URL — if provided, skip API call and show this directly */
    cachedUrl?: string | null
    /** Called when a new image is generated, so parent can cache it */
    onUrlGenerated?: (url: string) => void
}

export default function ImageGenPanel({
    defaultTopic = '',
    color = '#8b5cf6',
    hideTopic = false,
    triggerTopic,
    cachedUrl,
    onUrlGenerated,
}: Props) {
    const { apiKey } = useApp()
    const [topic, setTopic] = useState(defaultTopic)
    // Initialize from cachedUrl so switching back to a question reuses the existing image
    const [imageUrl, setImageUrl] = useState<string | null>(cachedUrl ?? null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const prevTriggerRef = useRef<string | undefined>(undefined)

    // Core generate function — accepts an explicit topic to avoid stale closure
    const generateWithTopic = useCallback(async (t: string) => {
        if (!t.trim() || !apiKey) {
            if (!apiKey) setError('Cần API Key trong Settings để tạo ảnh.')
            return
        }
        setError('')
        setLoading(true)
        setImageUrl(null)
        try {
            const fullPrompt =
                `Create a realistic, workplace or everyday life photograph suitable for a TOEIC English test. ` +
                `Scene: ${t}. ` +
                `Style: high quality, professional, clear lighting, no text or watermarks.`
            const url = await generateImage(apiKey, fullPrompt)
            setImageUrl(url)
            onUrlGenerated?.(url)
        } catch (e: any) {
            setError(e.message || 'Lỗi khi tạo ảnh.')
        } finally {
            setLoading(false)
        }
    }, [apiKey])

    // Sync cachedUrl into local state if parent provides one after mount
    useEffect(() => {
        if (cachedUrl && !imageUrl) {
            setImageUrl(cachedUrl)
        }
    }, [cachedUrl]) // eslint-disable-line react-hooks/exhaustive-deps

    // Auto-generate when triggerTopic changes — but ONLY if no image exists yet (including cache)
    useEffect(() => {
        if (triggerTopic && triggerTopic !== prevTriggerRef.current) {
            prevTriggerRef.current = triggerTopic
            setTopic(triggerTopic)
            // Skip generation if we already have a cached/generated image
            if (!imageUrl && !cachedUrl) generateWithTopic(triggerTopic)
        }
    }, [triggerTopic, generateWithTopic]) // eslint-disable-line react-hooks/exhaustive-deps

    const handleManualGenerate = () => generateWithTopic(topic)

    return (
        <div style={{ marginBottom: '20px' }}>
            {/* Topic input — hidden when hideTopic=true (AI controls the topic) */}
            {!hideTopic && (
                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', alignItems: 'center' }}>
                    <input
                        type="text"
                        value={topic}
                        onChange={e => setTopic(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleManualGenerate()}
                        placeholder="Nhập chủ đề ảnh (vd: Two colleagues discussing a report)"
                        style={{
                            flex: 1,
                            padding: '9px 14px',
                            borderRadius: '10px',
                            border: `1px solid ${color}30`,
                            background: `${color}08`,
                            color: 'white',
                            fontSize: '13px',
                            outline: 'none',
                            boxSizing: 'border-box',
                        }}
                    />
                    <button
                        onClick={handleManualGenerate}
                        disabled={loading || !topic.trim()}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '6px',
                            padding: '9px 16px',
                            borderRadius: '10px',
                            border: 'none',
                            background: loading ? 'rgba(255,255,255,0.06)' : `linear-gradient(135deg, ${color}, ${color}bb)`,
                            color: 'white',
                            fontSize: '13px', fontWeight: 600,
                            cursor: loading || !topic.trim() ? 'not-allowed' : 'pointer',
                            opacity: loading || !topic.trim() ? 0.6 : 1,
                            transition: 'all 0.2s',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                        }}
                    >
                        {loading
                            ? <><div style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />Đang tạo...</>
                            : imageUrl ? <><RefreshCw size={14} />Tạo lại</> : <><Sparkles size={14} />Tạo ảnh 🖼️</>
                        }
                    </button>
                </div>
            )}

            {/* When topic is hidden, show a compact regenerate button below the image */}
            {hideTopic && imageUrl && !loading && (
                <div style={{ marginBottom: '8px' }}>
                    <button
                        onClick={handleManualGenerate}
                        disabled={loading}
                        style={{
                            display: 'inline-flex', alignItems: 'center', gap: '6px',
                            padding: '5px 12px', borderRadius: '8px',
                            border: `1px solid ${color}30`,
                            background: `${color}08`,
                            color: color,
                            fontSize: '12px', fontWeight: 600,
                            cursor: 'pointer', transition: 'all 0.15s',
                        }}
                    >
                        <RefreshCw size={12} />Tạo ảnh khác
                    </button>
                </div>
            )}

            {/* Error */}
            {error && (
                <div style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '10px 14px', borderRadius: '8px',
                    background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                    color: '#fca5a5', fontSize: '13px', marginBottom: '10px',
                }}>
                    <AlertCircle size={14} />{error}
                </div>
            )}

            {/* Loading skeleton */}
            <AnimatePresence>
                {loading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        style={{
                            width: '100%', aspectRatio: '4/3', maxHeight: '300px',
                            borderRadius: '12px',
                            background: 'linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.04) 75%)',
                            backgroundSize: '200% 100%',
                            animation: 'shimmer 1.5s infinite',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                    >
                        <div style={{ textAlign: 'center', color: '#475569' }}>
                            <Sparkles size={28} style={{ marginBottom: '8px', opacity: 0.5 }} />
                            <div style={{ fontSize: '13px' }}>Nano Banana đang vẽ ảnh...</div>
                        </div>
                    </motion.div>
                )}

                {/* Generated image */}
                {imageUrl && !loading && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3 }}
                        style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden' }}
                    >
                        <img
                            src={imageUrl}
                            alt="Generated TOEIC scene"
                            style={{
                                width: '100%',
                                maxHeight: '320px',
                                objectFit: 'cover',
                                display: 'block',
                                borderRadius: '12px',
                                border: `1px solid ${color}30`,
                            }}
                        />
                        <div style={{
                            position: 'absolute', bottom: '8px', right: '10px',
                            padding: '3px 8px', borderRadius: '6px',
                            background: 'rgba(0,0,0,0.6)',
                            fontSize: '10px', color: 'rgba(255,255,255,0.6)',
                            backdropFilter: 'blur(4px)',
                        }}>
                            Nano Banana ✨
                        </div>
                    </motion.div>
                )}

                {/* Placeholder when hideTopic and no image yet */}
                {hideTopic && !imageUrl && !loading && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        style={{
                            width: '100%', aspectRatio: '4/3', maxHeight: '220px',
                            borderRadius: '12px',
                            border: `1px dashed ${color}30`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            flexDirection: 'column', gap: '8px',
                            color: '#475569', fontSize: '13px',
                        }}
                    >
                        <Sparkles size={24} style={{ opacity: 0.4, color }} />
                        <span>Nhấn <strong style={{ color }}>Tạo câu hỏi mới</strong> để sinh ảnh tự động</span>
                    </motion.div>
                )}
            </AnimatePresence>

            <style>{`
                @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
                @keyframes spin { to { transform: rotate(360deg); } }
            `}</style>
        </div>
    )
}
