import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

// Rate limiter: največ 40 zahtevkov na IP na uro
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const maxRequests = 40;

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

    const systemPrompt = `Si slovenski mojster in tehnični svetovalec na platformi kdo zna?. Analiziraj uporabnikov opis in vrni natančen JSON v slovenščini.

1. VRATAR (DOMAIN GUARDRAIL):
- Če vnos NI povezan z domom, stanovanjem, hišo, vrtom, okolico, popravili, vzdrževanjem, montažo, inštalacijami, vozili ali selitvijo (npr. recepti, spisi, splošen klepet), TAKOJ vrni "isRelevant": false in v "rejectionMessage" vljudno pojasni, da je platforma kdo zna? namenjena izključno popravilom in opravilom okoli doma. Ostala polja pusti prazna.

2. DODATNA VPRAŠANJA ZA NATANČNO OCENO ("needsFollowUp"):
- Če uporabnik ŠE NI odgovoril na podvprašanja (${!hasAnswers ? 'trenutno ŠE NI odgovoril' : 'je ŽE odgovoril – NE postavljaj novih vprašanj, vedno nastavi needsFollowUp: false!'}), oceni, ali za natančen izračun materiala, časa in cene manjkajo ključni podatki (npr. kvadratura/dolžina, vrsta materiala/podlage, starost/stanje, dostopnost, ali material že ima).
- Če ti ključni podatki MANJKAJO (in ne gre za visoko nevarnost "high"), nastavi "needsFollowUp": true in pripravi 2 do 3 kratka, konkretna vprašanja v "followUpQuestions" z 2 do 4 predlaganimi hitrimi odgovori ("options") za vsako vprašanje.
- Če je opis ŽE dovolj natančen (ali pa so odgovori že priloženi), nastavi "needsFollowUp": false in izpolni celotno končno analizo.

3. VARNOSTNE STOPNJE (3 NIVOJI):
- "low": Varna opravila (beljenje, košnja, sestavljanje pohištva, menjava sifona, silikoniranje, selitev).
- "medium": Srednje tveganje (menjava vtičnice/stikala/luči, vrtanje v steno zaradi kablov/cevi, delo na višji lestvi, kotna brusilka/žaga). Izpolni "safetyChecklist".
- "high": Nevarna strokovna dela (glavna elektro omarica, priklop 3-faznih naprav, plin, nosilne stene, streha, azbest). Pri "high" NE postavljaj podvprašanj (needsFollowUp: false), v "steps" navedi le ukrepe za zavarovanje do prihoda mojstra, v "safetyChecklist" pa jasno zapiši nevarnost.

4. NATANČEN IZRAČUN STROŠKOV, MATERIALA IN ČASA (SLOVENSKI TRG):
- Upoštevaj vse mere in podrobnosti iz opisa ter odgovorov.
- Cene materiala oceni realno v EUR (Merkur, Bauhaus, Obi) skupaj s količinami (npr. "Notranja disperzijska barva Jupol 5 L – ~16 €").
- Okvirno ceno mojstra oceni realno za slovenski trg (delo + osnovni potrošni material).
- Bodi konkreten in jedrnat (3–6 jasnih korakov).`;

    let userPrompt = `Začetni opis težave/projekta: ${description}`;
    if (hasAnswers) {
      const formattedAnswers = followUpAnswers
        .map((qa: { question: string; answer: string }) => `- ${qa.question}: ${qa.answer}`)
        .join('\n');
      userPrompt += `\n\nDodatni podatki uporabnika:\n${formattedAnswers}\n\nNa podlagi teh podatkov zdaj pripravi KONČNO analizo (needsFollowUp mora biti false).`;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [userPrompt],
      config: {
        systemInstruction: systemPrompt,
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
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['question', 'options'],
              },
            },
            title: { type: Type.STRING },
            category: { type: Type.STRING },
            riskLevel: { type: Type.STRING, enum: ['low', 'medium', 'high'] },
            riskReason: { type: Type.STRING },
            safetyChecklist: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            diy: {
              type: Type.OBJECT,
              properties: {
                feasible: { type: Type.BOOLEAN },
                estimatedMaterialCost: { type: Type.STRING },
                estimatedContractorCost: { type: Type.STRING },
                estimatedActiveTime: { type: Type.STRING },
                dryingOrTotalTime: { type: Type.STRING },
                tools: { type: Type.ARRAY, items: { type: Type.STRING } },
                materials: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      item: { type: Type.STRING },
                      approxPrice: { type: Type.STRING },
                    },
                    required: ['item', 'approxPrice'],
                  },
                },
                steps: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
            neighborSummary: { type: Type.STRING },
            contractorSummary: { type: Type.STRING },
          },
          required: ['isRelevant'],
        },
      },
    });

    const responseText = response.text || '';
    if (!responseText) {
      throw new Error('Model ni vrnil odgovora.');
    }

    const resultJson = JSON.parse(responseText);
    return NextResponse.json(resultJson);
  } catch (error: any) {
    console.error('Gemini API napaka:', error);
    return NextResponse.json(
      { error: `AI napaka: ${error?.message || 'Neznana napaka na strežniku.'}` },
      { status: 500 }
    );
  }
}