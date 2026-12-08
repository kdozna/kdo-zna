import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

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

    // 1. KORAK: Preverjanje ustreznosti + kratka vprašanja za kristalizacijo problema
    if (!hasAnswers) {
      const qPrompt = `Si slovenski mojster na platformi kdo zna?.
1. Če opis NI povezan z domom, stanovanjem, hišo, vrtom, okolico, popravili, montažo, inštalacijami, vozili ali selitvijo, vrni isRelevant: false in v rejectionMessage vljudno pojasni, da je platforma namenjena popravilom in opravilom doma.
2. Če gre za nevarno delo (glavna elektro omarica, plin, nosilne stene, streha, azbest), vrni isRelevant: true, needsFollowUp: false.
3. Če opis že vsebuje točne mere in materiale, vrni isRelevant: true, needsFollowUp: false.
4. Sicer vrni isRelevant: true, needsFollowUp: true in 3 kratka, konkretna tehnična vprašanja (mere, material podlage, stanje) z 3 kratkimi možnostmi odgovora.`;

      const qRes = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: [`Opis: ${description}`],
        config: {
          systemInstruction: qPrompt,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isRelevant: { type: Type.BOOLEAN },
              rejectionMessage: { type: Type.STRING },
              needsFollowUp: { type: Type.BOOLEAN },
              questions: {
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

      const qData = JSON.parse(qRes.text || '{}');
      if (qData.isRelevant === false || qData.needsFollowUp === true) {
        return NextResponse.json(qData);
      }
    }

    // 2. KORAK: Končni tehnični načrt + enoten urejen naslov in povzetek (brez cen)
    const planPrompt = `Si izkušen slovenski mojster na platformi kdo zna?. Pripravi jedrnat, natančen tehnični načrt v slovenščini (BREZ cen v evrih).
- title: Jasen, kratek in strokoven naslov projekta ali popravila (npr. "Menjava kuhinjskega PVC sifona" ali "Beljenje dnevne sobe 25 m²").
- summary: Enoten, lepo oblikovan in jedrnat opis težave oziroma projekta (2 do 3 stavki), ki združi začetni opis in vse tehnične podatke/mere iz odgovorov v čist opis za sosede in mojstre. Ne kopiraj surovih uporabnikovih besed ali vprašanj.
- riskLevel: "low" (varno), "medium" (elektrika/vtičnice, vrtanje v steno, lestev, kotna brusilka -> izpolni safetyChecklist), "high" (glavna omarica, plin, nosilne stene, streha -> v steps navedi le zavarovanje do prihoda mojstra).
- tools: 3 do 6 kosov orodja.
- materials: 3 do 6 postavk materiala z natančno količino (npr. "Disperzijska barva Jupol – cca. 5 L").
- steps: 4 do 6 jasnih korakov izvedbe (1 do 2 kratka stavka na korak).
- commonMistakes: 2 do 3 kratka opozorila.`;

    const answersText = hasAnswers
      ? followUpAnswers.map((qa: { question: string; answer: string }) => `- ${qa.question}: ${qa.answer}`).join('\n')
      : 'Ni dodatnih podatkov.';

    const planRes = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [`Projekt: ${description}\nPodrobnosti:\n${answersText}`],
      config: {
        systemInstruction: planPrompt,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            category: { type: Type.STRING },
            riskLevel: { type: Type.STRING, enum: ['low', 'medium', 'high'] },
            riskReason: { type: Type.STRING },
            safetyChecklist: { type: Type.ARRAY, items: { type: Type.STRING } },
            difficulty: { type: Type.STRING },
            activeTime: { type: Type.STRING },
            totalTime: { type: Type.STRING },
            tools: { type: Type.ARRAY, items: { type: Type.STRING } },
            materials: { type: Type.ARRAY, items: { type: Type.STRING } },
            steps: { type: Type.ARRAY, items: { type: Type.STRING } },
            commonMistakes: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['title', 'summary', 'category', 'riskLevel', 'difficulty', 'activeTime', 'totalTime', 'tools', 'materials', 'steps'],
        },
      },
    });

    const planData = JSON.parse(planResponseText(planRes));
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

function planResponseText(res: any): string {
  return res.text || '{}';
}