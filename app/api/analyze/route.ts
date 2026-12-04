import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

// Rate limiter: največ 25 zahtevkov na IP na uro
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const maxRequests = 25;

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

    const { description, imageBase64, mimeType } = await req.json();

    if (!description && !imageBase64) {
      return NextResponse.json({ error: 'Vnesite opis ali priložite sliko.' }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: 'Manjka GEMINI_API_KEY v nastavitvah strežnika.' }, { status: 500 });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const systemPrompt = `Si slovenski mojster in tehnični svetovalec na platformi Popravi.si. Analiziraj opis in/ali sliko ter vrni jedrnat, natančen JSON v slovenščini.

1. VRATAR (DOMAIN GUARDRAIL):
- Če vnos ali slika NI povezana z domom, stanovanjem, hišo, vrtom, okolico, popravili, vzdrževanjem, montažo, inštalacijami, vozili ali selitvijo (npr. recepti, spisi, splošen klepet), TAKOJ vrni "isRelevant": false in v "rejectionMessage" vljudno pojasni, da je Popravi.si namenjen izključno popravilom in opravilom okoli doma. Ostala polja pusti prazna.

2. VARNOSTNE STOPNJE (3 NIVOJI):
- "low": Varna opravila (beljenje, košnja, sestavljanje pohištva, menjava sifona, silikoniranje, selitev).
- "medium": Srednje tveganje (menjava vtičnice/stikala/luči, vrtanje v steno zaradi kablov/cevi, delo na višji lestvi, kotna brusilka/žaga). Izpolni "safetyChecklist" (obvezni varnostni ukrepi pred začetkom).
- "high": Nevarna strokovna dela (glavna elektro omarica, priklop 3-faznih naprav, plin, nosilne stene, streha, azbest). Pri "high" v "steps" navedi le ukrepe za zavarovanje do prihoda mojstra, v "safetyChecklist" pa jasno zapiši nevarnost.

3. STROŠKI, MATERIAL IN ČAS (SLOVENSKI TRG):
- Cene oceni realno v EUR (Merkur, Bauhaus, Obi) za povprečno velikost posega, če dimenzija ni navedena.
- Bodi konkreten in jedrnat (3–6 jasnih korakov).`;

    const contents: any[] = [];
    if (imageBase64 && mimeType) {
      contents.push({
        inlineData: { data: imageBase64, mimeType: mimeType },
      });
    }
    contents.push(`Opis težave/projekta: ${description || 'Glej priloženo sliko.'}`);

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        isRelevant: { type: Type.BOOLEAN },
        rejectionMessage: { type: Type.STRING },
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
    };

    const modelsToTry = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
    let responseText = '';
    let lastError: any = null;

    for (const modelName of modelsToTry) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: contents,
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: 'application/json',
            responseSchema: responseSchema,
          },
        });
        responseText = response.text || '';
        if (responseText) break;
      } catch (err: any) {
        lastError = err;
        console.warn(`Model ${modelName} napaka:`, err?.message);
      }
    }

    if (!responseText) {
      throw lastError || new Error('Model ni vrnil odgovora.');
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