// Gemini API service for TOEIC evaluation
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent'

export interface EvaluationResult {
    score: number
    maxScore: number
    pronunciation?: number
    fluency?: number
    grammar?: number
    vocabulary?: number
    coherence?: number
    taskCompletion?: number
    feedback: string
    strengths: string[]
    improvements: string[]
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

async function callGemini(apiKey: string, prompt: string, retries = 3): Promise<string> {
    for (let attempt = 1; attempt <= retries; attempt++) {
        const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 1024,
                },
            }),
        })

        if (response.status === 429) {
            const errBody = await response.json().catch(() => ({}))
            const detail = errBody?.error?.details?.find((d: any) => d.metadata?.quota_limit_value === '0')

            if (detail) {
                // Project quota is 0 — retrying won't help
                throw new Error(
                    '🚫 Quota API đã hết cho hôm nay. ' +
                    'Gemini Free Tier chỉ cho phép ~20 lần/ngày (20 RPD). ' +
                    'Vui lòng đợi đến ngày mai hoặc nâng cấp lên trả phí.'
                )
            }

            // Temporary rate limit — retry with backoff
            if (attempt < retries) {
                const waitMs = 10000 * attempt // 10s, 20s, 30s
                await sleep(waitMs)
                continue
            }
            // All retries exhausted
            throw new Error(
                '⚠️ Vượt quá giới hạn API (rate limit). ' +
                'Gemini Free Tier cho phép ~15 requests/phút. ' +
                'Vui lòng đợi 1-2 phút rồi thử lại.'
            )
        }

        if (!response.ok) {
            const err = await response.json().catch(() => ({}))
            const msg = err?.error?.message || `HTTP ${response.status}`
            if (msg.includes('API_KEY_INVALID') || msg.includes('API key not valid')) {
                throw new Error('🔑 API Key không hợp lệ. Vui lòng kiểm tra lại trong Settings.')
            }
            throw new Error(`Gemini API lỗi: ${msg}`)
        }

        const data = await response.json()
        return data.candidates?.[0]?.content?.parts?.[0]?.text || ''
    }
    throw new Error('Không thể kết nối Gemini API sau nhiều lần thử.')
}

function parseJsonFromText(text: string): any {
    const match = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\{[\s\S]*\}/)
    const jsonStr = match ? (match[1] || match[0]) : text
    return JSON.parse(jsonStr)
}

export async function evaluateSpeaking(
    apiKey: string,
    transcript: string,
    partName: string,
    taskDescription: string
): Promise<EvaluationResult> {
    const prompt = `You are an expert TOEIC Speaking examiner. Evaluate the following spoken response for ${partName}.

Task: ${taskDescription}

Transcript of spoken response:
"${transcript}"

Score criteria (TOEIC SW Official Rubric):
- Pronunciation (0-3): clarity, accent, phoneme accuracy
- Fluency (0-3): pace, hesitations, natural flow
- Grammar (0-3): accuracy of structures
- Vocabulary (0-3): range and appropriateness
- Coherence (0-3): logical organization

Provide evaluation as JSON only:
{
  "score": <total 0-15>,
  "maxScore": 15,
  "pronunciation": <0-3>,
  "fluency": <0-3>,
  "grammar": <0-3>,
  "vocabulary": <0-3>,
  "coherence": <0-3>,
  "feedback": "<2-3 sentence overall feedback in Vietnamese>",
  "strengths": ["<strength 1>", "<strength 2>"],
  "improvements": ["<improvement 1>", "<improvement 2>"]
}

Return ONLY the JSON object, no other text.`

    const text = await callGemini(apiKey, prompt)
    try {
        const parsed = parseJsonFromText(text)
        return parsed as EvaluationResult
    } catch {
        return {
            score: 0,
            maxScore: 15,
            feedback: text,
            strengths: [],
            improvements: ['Unable to parse response. Please try again.'],
        }
    }
}

export async function evaluateWriting(
    apiKey: string,
    answer: string,
    partName: string,
    taskDescription: string
): Promise<EvaluationResult> {
    const prompt = `You are an expert TOEIC Writing examiner. Evaluate the following written response for ${partName}.

Task: ${taskDescription}

Student's response:
"${answer}"

Score criteria (TOEIC SW Official Rubric):
- Grammar (0-5): sentence structure accuracy, variety
- Vocabulary (0-5): range, word choice, appropriateness
- Coherence & Organization (0-5): logical flow, paragraph structure
- Task Completion (0-5): relevance, completeness

Provide evaluation as JSON only:
{
  "score": <total 0-20>,
  "maxScore": 20,
  "grammar": <0-5>,
  "vocabulary": <0-5>,
  "coherence": <0-5>,
  "taskCompletion": <0-5>,
  "feedback": "<2-3 sentence overall feedback in Vietnamese>",
  "strengths": ["<strength 1>", "<strength 2>"],
  "improvements": ["<improvement 1>", "<improvement 2>", "<improvement 3>"]
}

Return ONLY the JSON object, no other text.`

    const text = await callGemini(apiKey, prompt)
    try {
        const parsed = parseJsonFromText(text)
        return parsed as EvaluationResult
    } catch {
        return {
            score: 0,
            maxScore: 20,
            feedback: text,
            strengths: [],
            improvements: ['Unable to parse response. Please try again.'],
        }
    }
}

// ── Question Generation ───────────────────────────────────────────────────────

export type ToeicTaskType =
    | 'read_aloud'          // Speaking Q1-2
    | 'describe_picture'    // Speaking Q3-4
    | 'respond_questions'   // Speaking Q5-7 (returns 3 questions)
    | 'respond_with_info'   // Speaking Q8-10 (returns a schedule/table)
    | 'express_opinion'     // Speaking Q11
    | 'write_sentence'      // Writing Q1-5 (returns 2 keywords + imageTopic)
    | 'respond_email'       // Writing Q6-7
    | 'opinion_essay'       // Writing Q8

export interface GeneratedQuestion {
    context: string         // Main content (passage / email / table / question)
    prompt?: string         // Instruction shown above the context
    imageTopic?: string     // For picture-based tasks
    keywords?: string       // For write_sentence: "WORD1 / WORD2"
}

const QUESTION_PROMPTS: Record<ToeicTaskType, string> = {
    read_aloud: `Generate a realistic TOEIC Speaking "Read a Text Aloud" passage.
It should be 3–4 sentences appropriate for a professional/workplace context (e.g., a news update, announcement, voicemail intro, advertisement).
Return JSON: { "context": "<passage text>" }`,

    describe_picture: `Generate a vivid, realistic description of a scene for a TOEIC Speaking "Describe a Picture" question.
The scene should be a workplace or everyday life setting (office, store, airport, restaurant, park, etc.).
Return JSON: { "imageTopic": "<short English scene description for image generation>", "prompt": "Describe the picture below in as much detail as possible." }`,

    respond_questions: `Generate a TOEIC Speaking "Respond to Questions" set.
Create a survey topic and 3 progressive questions (Q5=15s, Q6=15s, Q7=30s).
Return JSON: {
  "context": "<topic description and 3 questions formatted as Q5: ... Q6: ... Q7: ...>"
}`,

    respond_with_info: `Generate a realistic TOEIC Speaking "Respond to Questions Using Information Provided" table or schedule.
It should be a realistic workplace document: conference agenda, flight schedule, workshop timetable, etc. (8–10 rows with times, events, locations).
Also provide 3 progressive questions (Q8=15s, Q9=15s, Q10=30s) at the end.
Return JSON: { "context": "<full formatted table as plain text using ASCII box style, followed by Q8: ... Q9: ... Q10: ...>" }`,

    express_opinion: `Generate a TOEIC Speaking "Express an Opinion" question.
It should be a clear agree/disagree statement about a workplace, social, or technology topic.
Return JSON: {
  "context": "Do you agree or disagree with the following statement?\\n\\n\\"<statement>\\"\\n\\nGive your opinion and support it with specific reasons and examples."
}`,

    write_sentence: `Generate a TOEIC Writing "Write a Sentence Based on a Picture" question.
Choose two thematically related English words (verbs, nouns, or adjectives) suitable for TOEIC level.
Return JSON: {
  "keywords": "WORD1 / WORD2",
  "imageTopic": "<short English description of a realistic scene that both words relate to>",
  "prompt": "Write ONE sentence that describes the picture and uses BOTH words:\\n\\nWORD1 / WORD2",
  "context": ""
}`,

    respond_email: `Generate a realistic TOEIC Writing "Respond to a Written Request" email or memo.
It should be a professional workplace email (meeting invite, HR policy, client request, etc.) with clear context.
Also provide 2 bullet point instructions for the reply.
Return JSON: {
  "prompt": "Read the e-mail below and write a reply:\\n• <instruction 1>\\n• <instruction 2>",
  "context": "<full email/memo with From/To/Subject/Date/Body>"
}`,

    opinion_essay: `Generate a TOEIC Writing "Write an Opinion Essay" prompt.
It should present a clear workplace, social, or technology issue as an open question.
Return JSON: {
  "prompt": "Read the following question and write an essay of at least 300 words:",
  "context": "<essay prompt question asking for an opinion with reasons and examples>"
}`,
}

export async function generateToeicQuestion(
    apiKey: string,
    taskType: ToeicTaskType
): Promise<GeneratedQuestion> {
    const sysPrompt = QUESTION_PROMPTS[taskType]
    const fullPrompt = `${sysPrompt}\n\nReturn ONLY valid JSON, no markdown fences.`
    const text = await callGemini(apiKey, fullPrompt, 2)
    const json = parseJsonFromText(text)
    return {
        context: json.context ?? '',
        prompt: json.prompt,
        imageTopic: json.imageTopic,
        keywords: json.keywords,
    }
}
