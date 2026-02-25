// Gemini API service for TOEIC evaluation
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent'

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
    wordErrors?: string[]    // words mispronounced or skipped vs. the original
    accuracy?: number        // 0-100 accuracy % (speaking / writing)
    modelAnswer?: string     // sample perfect answer
    issues?: string[]        // specific errors/problems found (writing)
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
                    temperature: 0.9,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 1500,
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
    taskDescription: string,
    context?: string,    // For Q8-10: the schedule/document
    question?: string   // For Q8-10: the specific sub-question
): Promise<EvaluationResult> {
    const contextInfo = context ? `\n\nSupporting Document/Context:\n${context}` : ''
    const questionInfo = question ? `\n\nSpecific Question to answer:\n"${question}"` : ''

    const prompt = `You are a TOEIC Speaking examiner. Evaluate the spoken response below.

Task: ${partName}
Task description: ${taskDescription}${contextInfo}${questionInfo}

Spoken transcript:
"${transcript}"

Your job:
1. Estimate accuracy as a percentage (0-100). Consider completeness, relevance, and naturalness.
2. Write a short ideal model answer (1-4 sentences) a high-scoring candidate would give. Write in natural English.
3. List words from the transcript that were clearly mispronounced or incorrect (lowercase, no punctuation). Empty array if none.
4. Write 1-2 sentence overall feedback in Vietnamese.
5. List up to 2 strengths in Vietnamese (short bullets). Empty array if none.
6. List up to 2 improvements in Vietnamese (short bullets).

Return ONLY valid JSON:
{
  "accuracy": <0-100>,
  "modelAnswer": "<ideal sample answer in English>",
  "wordErrors": ["<word1>", "<word2>"],
  "feedback": "<overall feedback in Vietnamese>",
  "strengths": ["<strength 1>", "<strength 2>"],
  "improvements": ["<improvement 1>", "<improvement 2>"]
}`

    const text = await callGemini(apiKey, prompt)
    try {
        const parsed = parseJsonFromText(text)
        return {
            score: parsed.accuracy ?? 0,
            maxScore: 100,
            accuracy: parsed.accuracy ?? 0,
            modelAnswer: parsed.modelAnswer ?? '',
            wordErrors: parsed.wordErrors ?? [],
            feedback: parsed.feedback ?? '',
            strengths: parsed.strengths ?? [],
            improvements: parsed.improvements ?? [],
        } as EvaluationResult
    } catch {
        return {
            score: 0,
            maxScore: 100,
            feedback: '',
            strengths: [],
            improvements: [],
        }
    }
}

export async function evaluateWriting(
    apiKey: string,
    answer: string,
    partName: string,
    taskDescription: string,
    keywords?: string        // Q1-5 only: "WORD1 / WORD2"
): Promise<EvaluationResult> {
    const keywordsLine = keywords
        ? `\nRequired keywords: "${keywords}" — both must appear in the answer.`
        : ''
    const prompt = `You are a TOEIC Writing examiner. Evaluate the written response below.

Task: ${partName}
Task description: ${taskDescription}${keywordsLine}

Student's response:
"${answer}"

Your job:
1. Estimate overall accuracy/completeness as a percentage (0-100).
2. List specific errors or problems found (grammar, vocabulary, keyword usage, relevance). Max 4 short bullet points. Empty array if none.
3. Write a short ideal model answer a high-scoring candidate would write. Keep it concise and natural.

Return ONLY valid JSON:
{
  "accuracy": <0-100>,
  "issues": ["<issue 1>", "<issue 2>"],
  "modelAnswer": "<ideal model answer>"
}`

    const text = await callGemini(apiKey, prompt)
    try {
        const parsed = parseJsonFromText(text)
        return {
            score: parsed.accuracy ?? 0,
            maxScore: 100,
            accuracy: parsed.accuracy ?? 0,
            issues: parsed.issues ?? [],
            modelAnswer: parsed.modelAnswer ?? '',
            feedback: '',
            strengths: [],
            improvements: [],
        } as EvaluationResult
    } catch {
        return {
            score: 0,
            maxScore: 100,
            feedback: '',
            strengths: [],
            improvements: [],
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
    context: string         // Main content (passage / email / passage)
    document?: string       // Specific for Q8-10: The schedule/data in MD table format
    questions?: string[]    // Specific for Q8-10: Array of 3 questions
    prompt?: string         // Instruction shown above the context
    imageTopic?: string     // For picture-based tasks
    keywords?: string       // For write_sentence: "WORD1 / WORD2"
}

const QUESTION_PROMPTS: Record<ToeicTaskType, string> = {
    read_aloud: `Generate a TOEIC Speaking Question 1-2 (Read a Text Aloud) passage (60-80 words).
Return JSON: { "context": "<passage string>" }`,

    describe_picture: `Generate a description for TOEIC Speaking Question 3-4 (Describe a Picture).
Return JSON: {
  "imageTopic": "<vivid 1-2 sentence description for image generation>",
  "prompt": "Describe the picture below in as much detail as possible."
}`,

    respond_questions: `Generate a TOEIC Speaking Question 5-7 (Respond to Questions) set.
Return JSON: {
  "context": "Introduction: Imagine...\\n\\nQuestion 5: <15s question>\\nQuestion 6: <15s question>\\nQuestion 7: <30s question>"
}`,

    respond_with_info: `Generate a TOEIC Speaking Question 8-10 set. 
Requirement: The document MUST be a MARKDOWN TABLE (Schedule, Agenda, or Flight list).
Return JSON: {
  "document": "| Time | Event | Location |\\n|---|---|---|\\n| 09:00 | Registration | Lobby |\\n...",
  "questions": ["Question 8 text", "Question 9 text", "Question 10 text"]
}`,

    express_opinion: `Generate a TOEIC Speaking Question 11 (Express an Opinion) prompt.
Return JSON: {
  "context": "<Agree/Disagree or Preference question with background context>"
}`,

    write_sentence: `Generate a TOEIC Writing Question 1-5 (Write a Sentence) pair.
Return JSON: {
  "keywords": "WORD1 / WORD2",
  "imageTopic": "<scene description where both words apply>",
  "prompt": "Write ONE sentence that describes the picture and uses BOTH words:\\n\\nWORD1 / WORD2"
}`,

    respond_email: `Generate a TOEIC Writing Question 6-7 (Respond to Request) email and instructions.
Return JSON: {
  "prompt": "Read the e-mail below and write a reply:\\n• <instruction 1>\\n• <instruction 2>",
  "context": "<complete professional email with headers>"
}`,

    opinion_essay: `Generate a TOEIC Writing Question 8 (Opinion Essay) prompt.
Return JSON: {
  "prompt": "Read the following question and write an essay of at least 300 words:",
  "context": "<opinion question with 2-3 sentences of context>"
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
        document: json.document,
        questions: json.questions,
        prompt: json.prompt,
        imageTopic: json.imageTopic,
        keywords: json.keywords,
    }
}
