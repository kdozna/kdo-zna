export const SLOVENIAN_REGIONS = [
  'Pomurska',
  'Podravska',
  'Koroška',
  'Savinjska',
  'Zasavska',
  'Posavska',
  'Jugovzhodna Slovenija',
  'Osrednjeslovenska',
  'Gorenjska',
  'Primorsko-notranjska',
  'Goriška',
  'Obalno-kraška',
] as const;

export const MUNICIPALITY_TO_REGION: Record<string, string> = {
  // Pomurska
  'Apače': 'Pomurska', 'Beltinci': 'Pomurska', 'Cankova': 'Pomurska', 'Črenšovci': 'Pomurska',
  'Dobrovnik': 'Pomurska', 'Gornja Radgona': 'Pomurska', 'Gornji Petrovci': 'Pomurska', 'Grad': 'Pomurska',
  'Hodoš': 'Pomurska', 'Kobilje': 'Pomurska', 'Križevci': 'Pomurska', 'Kuzma': 'Pomurska',
  'Lendava': 'Pomurska', 'Ljutomer': 'Pomurska', 'Moravske Toplice': 'Pomurska', 'Murska Sobota': 'Pomurska',
  'Odranci': 'Pomurska', 'Puconci': 'Pomurska', 'Radenci': 'Pomurska', 'Razkrižje': 'Pomurska',
  'Rogašovci': 'Pomurska', 'Sveti Jurij ob Ščavnici': 'Pomurska', 'Šalovci': 'Pomurska', 'Tišina': 'Pomurska',
  'Turnišče': 'Pomurska', 'Velika Polana': 'Pomurska', 'Veržej': 'Pomurska',

  // Podravska
  'Benedikt': 'Podravska', 'Cerkvenjak': 'Podravska', 'Cirkulane': 'Podravska', 'Destrnik': 'Podravska',
  'Dornava': 'Podravska', 'Duplek': 'Podravska', 'Gorišnica': 'Podravska', 'Hajdina': 'Podravska',
  'Hoče - Slivnica': 'Podravska', 'Juršinci': 'Podravska', 'Kidričevo': 'Podravska', 'Kungota': 'Podravska',
  'Lenart': 'Podravska', 'Lovrenc na Pohorju': 'Podravska', 'Majšperk': 'Podravska', 'Makole': 'Podravska',
  'Maribor': 'Podravska', 'Markovci': 'Podravska', 'Miklavž na Dravskem polju': 'Podravska', 'Oplotnica': 'Podravska',
  'Ormož': 'Podravska', 'Pesnica': 'Podravska', 'Podlehnik': 'Podravska', 'Poljčane': 'Podravska',
  'Ptuj': 'Podravska', 'Rače - Fram': 'Podravska', 'Ruše': 'Podravska', 'Selnica ob Dravi': 'Podravska',
  'Slovenska Bistrica': 'Podravska', 'Središče ob Dravi': 'Podravska', 'Starše': 'Podravska', 'Sveta Ana': 'Podravska',
  'Sveta Trojica v Slovenskih goricah': 'Podravska', 'Sveti Andraž v Slovenskih goricah': 'Podravska',
  'Sveti Jurij v Slovenskih goricah': 'Podravska', 'Sveti Tomaž': 'Podravska', 'Šentilj': 'Podravska',
  'Trnovska vas': 'Podravska', 'Videm': 'Podravska', 'Zavrč': 'Podravska', 'Žetale': 'Podravska',

  // Koroška
  'Črna na Koroškem': 'Koroška', 'Dravograd': 'Koroška', 'Mežica': 'Koroška', 'Mislinja': 'Koroška',
  'Muta': 'Koroška', 'Podvelka': 'Koroška', 'Prevalje': 'Koroška', 'Radlje ob Dravi': 'Koroška',
  'Ravne na Koroškem': 'Koroška', 'Ribnica na Pohorju': 'Koroška', 'Slovenj Gradec': 'Koroška', 'Vuzenica': 'Koroška',

  // Savinjska
  'Braslovče': 'Savinjska', 'Celje': 'Savinjska', 'Dobje': 'Savinjska', 'Dobrna': 'Savinjska',
  'Gornji Grad': 'Savinjska', 'Kozje': 'Savinjska', 'Laško': 'Savinjska', 'Ljubno': 'Savinjska',
  'Luče': 'Savinjska', 'Mozirje': 'Savinjska', 'Nazarje': 'Savinjska', 'Podčetrtek': 'Savinjska',
  'Polzela': 'Savinjska', 'Prebold': 'Savinjska', 'Rečica ob Savinji': 'Savinjska', 'Rogaška Slatina': 'Savinjska',
  'Rogatec': 'Savinjska', 'Slovenske Konjice': 'Savinjska', 'Solčava': 'Savinjska', 'Šentjur': 'Savinjska',
  'Šmarje pri Jelšah': 'Savinjska', 'Šmartno ob Paki': 'Savinjska', 'Šoštanj': 'Savinjska', 'Štore': 'Savinjska',
  'Tabor': 'Savinjska', 'Velenje': 'Savinjska', 'Vitanje': 'Savinjska', 'Vojnik': 'Savinjska',
  'Vransko': 'Savinjska', 'Zreče': 'Savinjska', 'Žalec': 'Savinjska',

  // Zasavska
  'Hrastnik': 'Zasavska', 'Litija': 'Zasavska', 'Trbovlje': 'Zasavska', 'Zagorje ob Savi': 'Zasavska',

  // Posavska
  'Bistrica ob Sotli': 'Posavska', 'Brežice': 'Posavska', 'Kostanjevica na Krki': 'Posavska',
  'Krško': 'Posavska', 'Radeče': 'Posavska', 'Sevnica': 'Posavska',

  // Jugovzhodna Slovenija
  'Črnomelj': 'Jugovzhodna Slovenija', 'Dolenjske Toplice': 'Jugovzhodna Slovenija', 'Kočevje': 'Jugovzhodna Slovenija',
  'Kostel': 'Jugovzhodna Slovenija', 'Loški Potok': 'Jugovzhodna Slovenija', 'Metlika': 'Jugovzhodna Slovenija',
  'Mirna': 'Jugovzhodna Slovenija', 'Mirna Peč': 'Jugovzhodna Slovenija', 'Mokronog - Trebelno': 'Jugovzhodna Slovenija',
  'Novo mesto': 'Jugovzhodna Slovenija', 'Osilnica': 'Jugovzhodna Slovenija', 'Ribnica': 'Jugovzhodna Slovenija',
  'Semič': 'Jugovzhodna Slovenija', 'Sodražica': 'Jugovzhodna Slovenija', 'Straža': 'Jugovzhodna Slovenija',
  'Šentjernej': 'Jugovzhodna Slovenija', 'Šentrupert': 'Jugovzhodna Slovenija', 'Škocjan': 'Jugovzhodna Slovenija',
  'Šmarješke Toplice': 'Jugovzhodna Slovenija', 'Trebnje': 'Jugovzhodna Slovenija', 'Žužemberk': 'Jugovzhodna Slovenija',

  // Osrednjeslovenska
  'Borovnica': 'Osrednjeslovenska', 'Brezovica': 'Osrednjeslovenska', 'Dobrepolje': 'Osrednjeslovenska',
  'Dobrova - Polhov Gradec': 'Osrednjeslovenska', 'Dol pri Ljubljani': 'Osrednjeslovenska', 'Domžale': 'Osrednjeslovenska',
  'Grosuplje': 'Osrednjeslovenska', 'Horjul': 'Osrednjeslovenska', 'Ig': 'Osrednjeslovenska',
  'Ivančna Gorica': 'Osrednjeslovenska', 'Kamnik': 'Osrednjeslovenska', 'Komenda': 'Osrednjeslovenska',
  'Ljubljana': 'Osrednjeslovenska', 'Log - Dragomer': 'Osrednjeslovenska', 'Logatec': 'Osrednjeslovenska',
  'Lukovica': 'Osrednjeslovenska', 'Medvode': 'Osrednjeslovenska', 'Mengeš': 'Osrednjeslovenska',
  'Moravče': 'Osrednjeslovenska', 'Škofljica': 'Osrednjeslovenska', 'Šmartno pri Litiji': 'Osrednjeslovenska',
  'Trzin': 'Osrednjeslovenska', 'Velike Lašče': 'Osrednjeslovenska', 'Vodice': 'Osrednjeslovenska',
  'Vrhnika': 'Osrednjeslovenska',

  // Gorenjska
  'Bled': 'Gorenjska', 'Bohinj': 'Gorenjska', 'Cerklje na Gorenjskem': 'Gorenjska', 'Gorenja vas - Poljane': 'Gorenjska',
  'Gorje': 'Gorenjska', 'Jesenice': 'Gorenjska', 'Jezersko': 'Gorenjska', 'Kranj': 'Gorenjska',
  'Kranjska Gora': 'Gorenjska', 'Naklo': 'Gorenjska', 'Preddvor': 'Gorenjska', 'Radovljica': 'Gorenjska',
  'Šenčur': 'Gorenjska', 'Škofja Loka': 'Gorenjska', 'Tržič': 'Gorenjska', 'Železniki': 'Gorenjska',
  'Žiri': 'Gorenjska', 'Žirovnica': 'Gorenjska',

  // Primorsko-notranjska
  'Bloke': 'Primorsko-notranjska', 'Cerknica': 'Primorsko-notranjska', 'Ilirska Bistrica': 'Primorsko-notranjska',
  'Loška dolina': 'Primorsko-notranjska', 'Pivka': 'Primorsko-notranjska', 'Postojna': 'Primorsko-notranjska',

  // Goriška
  'Ajdovščina': 'Goriška', 'Bovec': 'Goriška', 'Brda': 'Goriška', 'Cerkno': 'Goriška',
  'Idrija': 'Goriška', 'Kanal ob Soči': 'Goriška', 'Kobarid': 'Goriška', 'Miren - Kostanjevica': 'Goriška',
  'Nova Gorica': 'Goriška', 'Renče - Vogrsko': 'Goriška', 'Šempeter - Vrtojba': 'Goriška', 'Tolmin': 'Goriška',
  'Vipava': 'Goriška',

  // Obalno-kraška
  'Ankaran': 'Obalno-kraška', 'Divača': 'Obalno-kraška', 'Hrpelje - Kozina': 'Obalno-kraška',
  'Izola': 'Obalno-kraška', 'Komen': 'Obalno-kraška', 'Koper': 'Obalno-kraška', 'Piran': 'Obalno-kraška',
  'Sežana': 'Obalno-kraška',
};

export const SLOVENIAN_CITIES = Object.keys(MUNICIPALITY_TO_REGION).sort((a, b) =>
  a.localeCompare(b, 'sl')
);

export function getRegionForCity(cityName: string): string {
  return MUNICIPALITY_TO_REGION[cityName] || 'Osrednjeslovenska';
}

// Približne GPS koordinate središč 12 regij za zemljevid Slovenije
export const REGION_CENTER_GPS: Record<string, { lat: number; lon: number }> = {
  'Pomurska': { lat: 46.6625, lon: 16.1664 },
  'Podravska': { lat: 46.4800, lon: 15.6500 },
  'Koroška': { lat: 46.5103, lon: 15.0804 },
  'Savinjska': { lat: 46.2397, lon: 15.2677 },
  'Zasavska': { lat: 46.1500, lon: 15.0500 },
  'Posavska': { lat: 45.9500, lon: 15.4900 },
  'Jugovzhodna Slovenija': { lat: 45.8040, lon: 15.1689 },
  'Osrednjeslovenska': { lat: 46.0569, lon: 14.5058 },
  'Gorenjska': { lat: 46.2389, lon: 14.3556 },
  'Primorsko-notranjska': { lat: 45.7744, lon: 14.2153 },
  'Goriška': { lat: 45.9560, lon: 13.6484 },
  'Obalno-kraška': { lat: 45.5481, lon: 13.7302 },
};