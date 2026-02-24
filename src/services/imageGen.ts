// Nano Banana = gemini-2.0-flash-exp-image-generation
// Generates an image from a text prompt using the Gemini image model.
// Returns a base64 data URL string (e.g. "data:image/png;base64,...")

const IMAGE_GEN_URL =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent'

export async function generateImage(apiKey: string, prompt: string): Promise<string> {
    const response = await fetch(`${IMAGE_GEN_URL}?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                responseModalities: ['TEXT', 'IMAGE'],
            },
        }),
    })

    if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        const msg = err?.error?.message || `HTTP ${response.status}`
        if (response.status === 429) {
            const detail = err?.error?.details?.find((d: any) => d.metadata?.quota_limit_value === '0')
            if (detail) throw new Error('🚫 Quota tạo ảnh đã hết hôm nay. Vui lòng thử lại ngày mai.')
            throw new Error('⚠️ Vượt giới hạn API. Đợi 1 phút rồi thử lại.')
        }
        throw new Error(`Lỗi tạo ảnh: ${msg}`)
    }

    const data = await response.json()

    // Find the image part in the response
    const parts: any[] = data?.candidates?.[0]?.content?.parts ?? []
    const imgPart = parts.find((p: any) => p.inlineData?.mimeType?.startsWith('image/'))
    if (!imgPart) throw new Error('Không nhận được ảnh từ API. Hãy thử lại.')

    const { mimeType, data: b64 } = imgPart.inlineData
    return `data:${mimeType};base64,${b64}`
}
