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

    const systemPrompt = `Si izkušen slovenski mojster in tehnični svetovalec na platformi kdo zna?. Tvoja naloga NI ocenjevanje cen, temveč natančna tehnična diagnostika projekta/težave, popis točnega materiala, orodja ter jasnih, varnih in podrobnih navodil za izvedbo.

1. VRATAR (DOMAIN GUARDRAIL):
- Če vnos NI povezan z domom, stanovanjem, hišo, vrtom, okolico, popravili, vzdrževanjem, montažo, inštalacijami, vozili ali selitvijo (npr. recepti, spisi, splošen klepet), TAKOJ vrni "isRelevant": false in v "rejectionMessage" vljudno pojasni, da je platforma kdo zna? namenjena izključno popravilom in opravilom okoli doma. Ostala polja pusti prazna.

2. DETAJLNA PODVPRAŠANJA ZA POPOLNO PREDSTAVO ("needsFollowUp"):
- Če uporabnik ŠE NI odgovoril na podvprašanja (${!hasAnswers ? 'trenutno ŠE NI odgovoril' : 'je ŽE odgovoril – NE postavljaj novih vprašanj, vedno nastavi needsFollowUp: false!'}), oceni, katere tehnične podrobnosti manjkajo za popolno predstavo o projektu (npr. natančne dimenzije/kvadratura, material podlage ali cevi, stanje/starost, dostopnost, pogoji v prostoru, ali je material že kupljen).
- Če te podrobnosti MANJKAJO (in ne gre za visoko nevarnost "high"), nastavi "needsFollowUp": true in pripravi 3 do 5 konkretnih, strokovnih podvprašanj v "followUpQuestions" z 2 do 4 predlaganimi hitrimi odgovori ("options") za vsako vprašanje.
- Če je opis ŽE izjemno podroben (ali pa so odgovori že priloženi), nastavi "needsFollowUp": false in pripravi končni tehnični načrt.

3. VARNOSTNE STOPNJE (3 NIVOJI):
- "low": Varna opravila (beljenje, košnja, sestavljanje pohištva, menjava sifona, silikoniranje, selitev).
- "medium": Srednje tveganje (menjava vtičnice/stikala/luči, vrtanje v steno zaradi kablov/cevi, delo na višji lestvi, kotna brusilka/žaga). Izpolni "safetyChecklist".
- "high": Nevarna strokovna dela (glavna elektro omarica, priklop 3-faznih naprav, plin, nosilne stene, streha, azbest). Pri "high" NE postavljaj podvprašanj (needsFollowUp: false), v "steps" navedi le ukrepe za zavarovanje do prihoda mojstra, v "safetyChecklist" pa jasno zapiši nevarnost.

4. PODROBEN TEHNIČNI NAČRT (BREZ CEN):
- NE navajaj nobenih cen v evrih.
- "difficulty": Oceni zahtevnost (npr. "Enostavno (primerno za začetnike)", "Srednje zahtevno (potrebna natančnost)", "Zahtevno (za izkušene ali mojstra)").
- "tools": Seznam vsega potrebnega orodja in zaščitne opreme.
- "materials": Natančen popis materiala skupaj s količino ali dimenzijo (npr. item: "Notranja disperzijska barva (npr. Jupol)", quantity: "cca. 5 L za 2 sloja", ali item: "PVC odtočni sifon fi 40 mm", quantity: "1 komplet").
- "steps": 5 do 8 podrobnih, kronološko urejenih korakov izvedbe (priprava, izvedba, kontrola/zaključek), napisanih razumljivo in strokovno.
- "commonMistakes": 2 do 4 najpogostejše napake začetnikov pri tem opravilu in kako se jim izogniti.
- "neighborSummary" in "contractorSummary": Jasna, jedrnata povzetka problema skupaj z vsemi dimenzijami in tehničnimi podatki iz uporabnikovih odgovorov.`;

    let userPrompt = `Začetni opis težave/projekta: ${description}`;
    if (hasAnswers) {
      const formattedAnswers = followUpAnswers
        .map((qa: { question: string; answer: string }) => `- ${qa.question}: ${qa.answer}`)
        .join('\n');
      userPrompt += `\n\nDodatni tehnični podatki uporabnika:\n${formattedAnswers}\n\nNa podlagi vseh teh podatkov zdaj pripravi KONČNI tehnični načrt (needsFollowUp mora biti false).`;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [userPrompt],
      config: {
        systemInstruction: systemPrompt,
        thinkingConfig: { thinkingBudget: 1024 },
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