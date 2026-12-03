import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

// Enostaven in-memory rate limiter (največ 8 AI analiz na IP naslov na uro)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000; // 1 ura
  const maxRequests = 8;

  const record = rateLimitMap.get(ip);
  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (record.count >= maxRequests) {
    return false;
  }

  record.count += 1;
  return true;
}

export async function POST(req: Request) {
  try {
    // 1. Rate limiting zaščita
    const ip = req.headers.get('x-forwarded-for') || 'local-user';
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Dosegli ste urno omejitev AI analiz (8/uro). Poskusite znova kasneje.' },
        { status: 429 }
      );
    }

    const { description, imageBase64, mimeType } = await req.json();

    if (!description && !imageBase64) {
      return NextResponse.json({ error: 'Vnesite opis ali priložite sliko.' }, { status: 400 });
    }

    // 2. Inicializacija pravega Gemini AI modela
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const systemPrompt = `Si strokovni tehnični svetovalec na slovenski platformi Popravi.si. 
Uporabnik je opisal težavo ali naložil sliko okvare/opravila v domu ali okolici.
Tvoja naloga je analizirati težavo in vrniti strukturiran JSON odgovor v brezhibni slovenščini.

STROGA VARNOSTNA PRAVILA:
- Če gre za elektriko pod napetostjo (elektro omarica, varovalke, priklop indukcijske plošče, pečice, bojlerja), plin, nosilne stene, streho na višini ali azbest, MORA biti riskLevel = "high".
- Pri riskLevel = "high" v DIY navodilih jasno opozori, zakaj je poseg nevaren in zakaj ga sme izvesti le pooblaščeni strokovnjak (izguba garancije, nevarnost udara/požara), ter navedi le, kaj naj uporabnik preveri pred prihodom mojstra.
- Če gre za preprosta, varna opravila (menjava sifona, košnja trave, sestavljanje pohištva, beljenje, silikoniranje, selitev), nastavi riskLevel = "low" in podaj jasna, praktična navodila po korakih, točen seznam orodja in materiala ter realen okvirni strošek v EUR za Slovenijo.`;

    const contents: any[] = [];
    if (imageBase64 && mimeType) {
      contents.push({
        inlineData: {
          data: imageBase64,
          mimeType: mimeType,
        },
      });
    }
    contents.push(description || 'Analiziraj priloženo sliko težave in predlagaj rešitev.');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: contents,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: 'Kratek, jasen naslov oglasa (npr. Priklop nove indukcijske plošče)' },
            category: { type: Type.STRING, description: 'Ena izmed: Vodovod, Elektrika, Hišna popravila, Slikopleskarstvo, Selitev in okolica' },
            riskLevel: { type: Type.STRING, enum: ['low', 'high'], description: 'high za nevarna strokovna dela (elektrika, plin, konstrukcija), sicer low' },
            riskReason: { type: Type.STRING, description: 'Kratka razlaga tveganja v slovenščini' },
            diy: {
              type: Type.OBJECT,
              properties: {
                feasible: { type: Type.BOOLEAN },
                estimatedCost: { type: Type.STRING, description: 'Okvirni strošek materiala v EUR (npr. 15–25 €)' },
                estimatedTime: { type: Type.STRING, description: 'Okvirni čas izvedbe (npr. 30 min)' },
                tools: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Seznam potrebnega orodja' },
                materials: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Seznam potrebnega materiala' },
                steps: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'Koraki popravila ali priprave na mojstra' },
              },
              required: ['feasible', 'estimatedCost', 'estimatedTime', 'tools', 'materials', 'steps'],
            },
            neighborSummary: { type: Type.STRING, description: 'Prijazen opis prošnje za sosedsko pomoč (če je varno)' },
            contractorSummary: { type: Type.STRING, description: 'Strokoven tehnični povzetek za mojstra/izvajalca' },
          },
          required: ['title', 'category', 'riskLevel', 'riskReason', 'diy', 'neighborSummary', 'contractorSummary'],
        },
      },
    });

    const resultJson = JSON.parse(response.text || '{}');
    return NextResponse.json(resultJson);
  } catch (error: any) {
    console.error('Gemini API napaka:', error);
    return NextResponse.json(
      { error: 'Prišlo je do napake pri AI analizi. Preverite GEMINI_API_KEY.' },
      { status: 500 }
    );
  }
}