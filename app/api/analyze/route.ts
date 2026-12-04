import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

// Rate limiter: največ 15 zahtevkov na IP na uro
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const maxRequests = 15;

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

    const { description, imageBase64, mimeType, clarifications } = await req.json();

    if (!description && !imageBase64) {
      return NextResponse.json({ error: 'Vnesite opis ali priložite sliko.' }, { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const systemPrompt = `Si vrhunski slovenski mojster, gradbeni inženir in tehnični svetovalec na platformi Popravi.si.
Tvoja naloga je analizirati uporabnikov vnos (besedilo in/ali sliko) in vrniti strukturiran JSON v brezhibni slovenščini.

1. PRAVILO VRATARJA (DOMAIN GUARDRAIL):
- Najprej preveri, ali je vnos ali slika povezana z domom, stanovanjem, hišo, vrtom, okolico, popravili, vzdrževanjem, montažo, inštalacijami, avtomobilom/kolesom ali selitvijo.
- Če uporabnik sprašuje po receptih (npr. jabolčni štrudel), šolskih spisih, programiranju, splošnem klepetu ali čemerkoli nepovezanem z opravili okoli doma, TAKOJ nastavi "isRelevant": false in v "rejectionMessage" napiši vljudno pojasnilo, da je Popravi.si namenjen izključno popravilom doma in opravilom v okolici. Ostala polja izpusti.

2. PRAVILO PODVPRAŠANJ (CLARIFYING QUESTIONS):
- Če uporabnik še NI podal odgovorov na podvprašanja (polje clarifications je prazno) IN je opis preveč splošen za natančen izračun materiala, časa ali cene (npr. "Rad bi pobelil sobo", "Pušča mi pipa", "Rad bi položil laminat", "Zamenjal bi vtičnico"), nastavi "isRelevant": true, "needsClarification": true in zastavi 2 do 3 kratka, konkretna vprašanja v "clarifyingQuestions" z 2–4 kratkimi predlaganimi odgovori (options). Ostala polja lahko takrat izpustiš.
- Če je opis že dovolj jasen (npr. "Menjava sifona pod kuhinjskim koritom, standardni PVC") ALI če uporabnik že pošilja odgovore na podvprašanja, nastavi "isRelevant": true, "needsClarification": false in obvezno izpolni VSA preostala polja (title, category, riskLevel, riskReason, safetyChecklist, diy, neighborSummary, contractorSummary)!

3. VARNOSTNI NIVOJI (3 STOPNJE):
- "low": Varna opravila (beljenje, košnja, sestavljanje pohištva, menjava sifona, silikoniranje, selitev).
- "medium": Srednje tveganje (menjava vtičnice/stikala/luči, vrtanje v steno zaradi kablov/cevi, delo na višji lestvi, uporaba kotne brusilke/žage). Obvezno izpolni "safetyChecklist".
- "high": Nevarna strokovna dela (glavna elektro omarica, priklop indukcijske plošče/pečice/bojlerja na 3 faze, plinske napeljave, nosilne stene, streha, azbest). Pri "high" v "steps" navedi izključno ukrepe za zavarovanje prostora do prihoda pooblaščenega mojstra, v "safetyChecklist" pa jasno zapiši, zakaj je poseg nevaren.

4. NATANČNOST STROŠKOV IN MATERIALA (SLOVENSKI TRG):
- Cene materiala in dela oceni realno v EUR glede na slovenske trgovine (Merkur, Bauhaus, Obi) in slovenske obrtnike.
- Vsak material navedi s količino in okvirno ceno (npr. "Notranja disperzijska barva Jupol 15L (~28 €)").`;

    const contents: any[] = [];
    if (imageBase64 && mimeType) {
      contents.push({
        inlineData: { data: imageBase64, mimeType: mimeType },
      });
    }

    let promptText = `Opis težave/projekta: ${description || 'Glej priloženo sliko.'}`;
    if (clarifications && Object.keys(clarifications).length > 0) {
      promptText += `\n\nDODATNI ODGOVORI UPORABNIKA NA PODVPRAŠANJA:\n${Object.entries(clarifications)
        .map(([q, a]) => `- ${q}: ${a}`)
        .join('\n')}\n\nZdaj imaš vse podatke. Nastavi needsClarification = false in pripravi končno natančno oceno z vsemi polji!`;
    }
    contents.push(promptText);

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: contents,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isRelevant: { type: Type.BOOLEAN },
            rejectionMessage: { type: Type.STRING },
            needsClarification: { type: Type.BOOLEAN },
            clarifyingQuestions: {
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
          required: ['isRelevant', 'needsClarification'],
        },
      },
    });

    const rawText = response.text || '{}';
    const resultJson = JSON.parse(rawText);
    return NextResponse.json(resultJson);
  } catch (error: any) {
    console.error('Gemini API napaka:', error);
    return NextResponse.json(
      { error: `Napaka pri AI analizi: ${error?.message || 'Poskusite znova.'}` },
      { status: 500 }
    );
  }
}