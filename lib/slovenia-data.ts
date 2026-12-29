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

export interface PostalCodeInfo {
  code: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
}

// Osnovni seznam poštnih številk s koordinatami za natančen izračun radija (km)
export const SLOVENIAN_POSTAL_CODES: PostalCodeInfo[] = [
  { code: '1000', name: 'Ljubljana', region: 'Osrednjeslovenska', lat: 46.0569, lon: 14.5058 },
  { code: '1230', name: 'Domžale', region: 'Osrednjeslovenska', lat: 46.1377, lon: 14.5937 },
  { code: '1241', name: 'Kamnik', region: 'Osrednjeslovenska', lat: 46.2259, lon: 14.6121 },
  { code: '1290', name: 'Grosuplje', region: 'Osrednjeslovenska', lat: 45.9558, lon: 14.6589 },
  { code: '1360', name: 'Vrhnika', region: 'Osrednjeslovenska', lat: 45.9635, lon: 14.2948 },
  { code: '2000', name: 'Maribor', region: 'Podravska', lat: 46.5547, lon: 15.6459 },
  { code: '2250', name: 'Ptuj', region: 'Podravska', lat: 46.4201, lon: 15.8702 },
  { code: '2270', name: 'Ormož', region: 'Podravska', lat: 46.4086, lon: 16.1539 },
  { code: '2310', name: 'Slovenska Bistrica', region: 'Podravska', lat: 46.3928, lon: 15.5744 },
  { code: '2317', name: 'Oplotnica', region: 'Podravska', lat: 46.3878, lon: 15.4467 },
  { code: '2380', name: 'Slovenj Gradec', region: 'Koroška', lat: 46.5103, lon: 15.0804 },
  { code: '2390', name: 'Ravne na Koroškem', region: 'Koroška', lat: 46.5430, lon: 14.9692 },
  { code: '3000', name: 'Celje', region: 'Savinjska', lat: 46.2397, lon: 15.2677 },
  { code: '3210', name: 'Slovenske Konjice', region: 'Savinjska', lat: 46.3367, lon: 15.4258 },
  { code: '3214', name: 'Zreče', region: 'Savinjska', lat: 46.3746, lon: 15.3853 },
  { code: '3320', name: 'Velenje', region: 'Savinjska', lat: 46.3592, lon: 15.1103 },
  { code: '3310', name: 'Žalec', region: 'Savinjska', lat: 46.2515, lon: 15.1639 },
  { code: '4000', name: 'Kranj', region: 'Gorenjska', lat: 46.2389, lon: 14.3556 },
  { code: '4220', name: 'Škofja Loka', region: 'Gorenjska', lat: 46.1655, lon: 14.3063 },
  { code: '4240', name: 'Radovljica', region: 'Gorenjska', lat: 46.3444, lon: 14.1744 },
  { code: '4260', name: 'Bled', region: 'Gorenjska', lat: 46.3683, lon: 14.1146 },
  { code: '4270', name: 'Jesenice', region: 'Gorenjska', lat: 46.4306, lon: 14.0669 },
  { code: '5000', name: 'Nova Gorica', region: 'Goriška', lat: 45.9560, lon: 13.6484 },
  { code: '5220', name: 'Tolmin', region: 'Goriška', lat: 46.1830, lon: 13.7332 },
  { code: '5270', name: 'Ajdovščina', region: 'Goriška', lat: 45.8860, lon: 13.9095 },
  { code: '5280', name: 'Idrija', region: 'Goriška', lat: 46.0028, lon: 14.0306 },
  { code: '6000', name: 'Koper', region: 'Obalno-kraška', lat: 45.5481, lon: 13.7302 },
  { code: '6210', name: 'Sežana', region: 'Obalno-kraška', lat: 45.7092, lon: 13.8733 },
  { code: '6230', name: 'Postojna', region: 'Primorsko-notranjska', lat: 45.7744, lon: 14.2153 },
  { code: '6310', name: 'Izola', region: 'Obalno-kraška', lat: 45.5369, lon: 13.6619 },
  { code: '6330', name: 'Piran', region: 'Obalno-kraška', lat: 45.5283, lon: 13.5681 },
  { code: '8000', name: 'Novo mesto', region: 'Jugovzhodna Slovenija', lat: 45.8040, lon: 15.1689 },
  { code: '8210', name: 'Trebnje', region: 'Jugovzhodna Slovenija', lat: 45.9042, lon: 15.0128 },
  { code: '8250', name: 'Brežice', region: 'Posavska', lat: 45.9033, lon: 15.5911 },
  { code: '8270', name: 'Krško', region: 'Posavska', lat: 45.9592, lon: 15.4917 },
  { code: '8290', name: 'Sevnica', region: 'Posavska', lat: 46.0078, lon: 15.3156 },
  { code: '9000', name: 'Murska Sobota', region: 'Pomurska', lat: 46.6625, lon: 16.1664 },
  { code: '9220', name: 'Lendava', region: 'Pomurska', lat: 46.5649, lon: 16.4509 },
  { code: '9240', name: 'Ljutomer', region: 'Pomurska', lat: 46.5208, lon: 16.1975 },
  { code: '9250', name: 'Gornja Radgona', region: 'Pomurska', lat: 46.6733, lon: 15.9922 },
];

// Haversine formula: izračun zračne razdalje v km med dvema GPS točkama
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// Najdi GPS koordinate za občino ali poštno številko (npr. "2317 Oplotnica", "Oplotnica" ali "2317")
export function getCoordinatesForLocation(locationText: string): { lat: number; lon: number } | null {
  if (!locationText) return null;
  const clean = locationText.trim().toLowerCase();

  const byExact = SLOVENIAN_POSTAL_CODES.find(
    (p) =>
      `${p.code} ${p.name}`.toLowerCase() === clean ||
      p.code === clean ||
      p.name.toLowerCase() === clean
  );
  if (byExact) return { lat: byExact.lat, lon: byExact.lon };

  const byPartial = SLOVENIAN_POSTAL_CODES.find(
    (p) => clean.includes(p.code) || clean.includes(p.name.toLowerCase())
  );
  if (byPartial) return { lat: byPartial.lat, lon: byPartial.lon };

  const region = getRegionForCity(locationText);
  return REGION_CENTER_GPS[region] || null;
}