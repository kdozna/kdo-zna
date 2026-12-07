import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

// Rate limiter: največ 50 zahtevkov na IP na uro
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const maxRequests = 50;

  const record = rateLimitMap.get(ip);
  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
    return true;
  }
  if (record.count >= maxRequests) return false;
  record.count += 1;
  return true;
}

// Varno branje JSON-a (odstrani morebitne markdown oznake ali odrezan konec)
function safeParseJson(rawText: string) {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    // Če se je niz odrezal na koncu, poskusimo zapreti odprte narekovaje in oklepaje
    let repaired = cleaned;
    const quoteCount = (repaired.match(/(?<!\\)"/g) || []).length;
    if (quoteCount % 2 !== 0) {
      repaired += '"';
    }
    const openBrackets = (repaired.match(/\[/g) || []).length - (repaired.match(/\]/g) || []).length;
    const openBraces = (repaired.match(/\{/g) || []).length - (repaired.match(/\}/g) || []).length;
    if (openBrackets > 0) repaired += ']'.repeat(openBrackets);
    if (openBraces > 0) repaired += '}'.repeat(openBraces);
    return JSON.parse(repaired);
  }
}

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for') || 'local-user';
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Dosegli ste urno omejitev AI analiz. Poskusite znova kasneje.' },
        { status: 429 }
      );
    }

    const { description, followUpAnswers } = await req.json();

    if (!description || !description.trim()) {
      return NextResponse.json({ error: 'Vnesite opis težave ali projekta.' }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: 'Manjka GEMINI_API_KEY v nastavitvah strežnika.' }, { status: 500 });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const hasAnswers = Array.isArray(followUpAnswers) && followUpAnswers.length > 0;

    // 1. FAZA: Hitro preverjanje ustreznosti + 3 kratka diagnostična vprašanja
    if (!hasAnswers) {
      const triagePrompt = `Si slovenski mojster na platformi kdo zna?.
Preveri opis uporabnika:
1. Če NI povezan z domom, stanovanjem, hišo, vrtom, okolico, popravili, montažo, inštalacijami, vozili ali selitvijo, vrni isRelevant: false in vljudno pojasnilo v rejectionMessage.
2. Če gre za nevarno strokovno delo (glavna elektro omarica, plin, nosilne stene, streha, azbest), vrni isRelevant: true, needsFollowUp: false.
3. Če je opis že popolnoma natančen z vsemi merami in materiali, vrni isRelevant: true, needsFollowUp: false.
4. Sicer vrni isRelevant: true, needsFollowUp: true in pripravi natanko 3 kratka, konkretna tehnična vprašanja z 3 kratkimi možnostmi odgovora za vsako.`;

      const triageResponse = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: [`Opis uporabnika: ${description}`],
        config: {
          systemInstruction: triagePrompt,
          temperature: 0.2,
          maxOutputTokens: 1500,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isRelevant: { type: Type.BOOLEAN },
              rejectionMessage: { type: Type.STRING },
              needsFollowUp: { type: Type.BOOLEAN },
              followUpQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['question', 'options'],
                },
              },
            },
            required: ['isRelevant'],
          },
        },
      });

      const triageData = safeParseJson(triageResponse.text || '{}');
      if (triageData.isRelevant === false || triageData.needsFollowUp === true) {
        return NextResponse.json(triageData);
      }
    }

    // 2. FAZA: Generiranje končnega tehničnega načrta
    const planPrompt = `Si izkušen slovenski mojster na platformi kdo zna?. Pripravi jedrnat, natančen tehnični načrt v slovenščini (BREZ cen v evrih).
- Varnostne stopnje: "low" (varno), "medium" (elektrika/vtičnice, vrtanje v steno, lestev, kotna brusilka -> izpolni safetyChecklist), "high" (glavna omarica, plin, nosilne stene, streha -> v steps navedi le zavarovanje do prihoda mojstra).
- Orodje: 3–6 kosov.
- Material: 3–7 postavk z natančno količino/dimenzijo (brez cen).
- Koraki: 4–6 jasnih, konkretnih korakov izvedbe (po 1–2 kratka stavka na korak).
- Pogoste napake: 2–3 kratka opozorila.
- neighborSummary in contractorSummary: 1–2 jedrnata stavka z vsemi tehničnimi podatki.`;

    const formattedAnswers = hasAnswers
      ? followUpAnswers
          .map((qa: { question: string; answer: string }) => `- ${qa.question}: ${qa.answer}`)
          .join('\n')
      : 'Brez dodatnih vprašanj.';

    const planResponse = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        `Opis projekta: ${description}\nDodatni podatki:\n${formattedAnswers}`,
      ],
      config: {
        systemInstruction: planPrompt,
        temperature: 0.2,
        maxOutputTokens: 4096,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            category: { type: Type.STRING },
            riskLevel: { type: Type.STRING, enum: ['low', 'medium', 'high'] },
            riskReason: { type: Type.STRING },
            safetyChecklist: { type: Type.ARRAY, items: { type: Type.STRING } },
            diy: {
              type: Type.OBJECT,
              properties: {
                feasible: { type: Type.BOOLEAN },
                difficulty: { type: Type.STRING },
                estimatedActiveTime: { type: Type.STRING },
                dryingOrTotalTime: { type: Type.STRING },
                tools: { type: Type.ARRAY, items: { type: Type.STRING } },
                materials: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      item: { type: Type.STRING },
                      quantity: { type: Type.STRING },
                    },
                    required: ['item', 'quantity'],
                  },
                },
                steps: { type: Type.ARRAY, items: { type: Type.STRING } },
                commonMistakes: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['feasible', 'difficulty', 'estimatedActiveTime', 'dryingOrTotalTime', 'tools', 'materials', 'steps'],
            },
            neighborSummary: { type: Type.STRING },
            contractorSummary: { type: Type.STRING },
          },
          required: ['title', 'category', 'riskLevel', 'diy', 'neighborSummary', 'contractorSummary'],
        },
      },
    });

    const planData = safeParseJson(planResponse.text || '{}');
    return NextResponse.json({
      isRelevant: true,
      needsFollowUp: false,
      ...planData,
    });
  } catch (error: any) {
    console.error('Gemini API napaka:', error);
    return NextResponse.json(
      { error: `AI napaka: ${error?.message || 'Neznana napaka na strežniku.'}` },
      { status: 500 }
    );
  }
}