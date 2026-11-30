import type { MealType } from '@/constants/categories';
import type { Unit } from '@/constants/units';
import type { CreateRecipeInput } from './service';

type Line = [name: string, quantity: number, unit: Unit];

interface Starter {
  name: string;
  emoji: string;
  mealTypes: MealType[];
  dishType: CreateRecipeInput['dishType'];
  servings: number;
  minutes: number;
  ingredients: Line[];
  steps: string[];
}

/** Home classics offered right after a family is created, so the app is not empty. */
export const STARTER_RECIPES: Starter[] = [
  {
    name: 'Pasulj sa kobasicom',
    emoji: '🍲',
    mealTypes: ['Ručak'],
    dishType: 'Glavno jelo',
    servings: 4,
    minutes: 120,
    ingredients: [['Pasulj', 500, 'g'], ['Kobasica', 300, 'g'], ['Crni luk', 2, 'kom'], ['Šargarepa', 1, 'kom'], ['Aleva paprika', 1, 'kašičica'], ['Brašno', 1, 'kašika'], ['Ulje', 3, 'kašika'], ['So', 1, 'kašičica']],
    steps: ['Pasulj potopi preko noći, pa ga obari i prospi prvu vodu.', 'Kuvaj pasulj sa šargarepom oko sat vremena.', 'Na ulju proprži luk, dodaj brašno i alevu papriku, pa sipaj u pasulj.', 'Dodaj kobasicu isečenu na kolutove i kuvaj još 20 minuta. Posoli.'],
  },
  {
    name: 'Sarma',
    emoji: '🥬',
    mealTypes: ['Ručak'],
    dishType: 'Glavno jelo',
    servings: 6,
    minutes: 180,
    ingredients: [['Kiseli kupus', 1, 'glavica'], ['Mleveno meso', 800, 'g'], ['Pirinač', 100, 'g'], ['Crni luk', 2, 'kom'], ['Suvo meso', 200, 'g'], ['Aleva paprika', 1, 'kašičica'], ['Biber', 1, 'kašičica']],
    steps: ['Proprži luk, dodaj meso, pirinač i začine.', 'Fil zavij u listove kupusa.', 'Sarme složi u šerpu sa suvim mesom i iseckanim kupusom.', 'Nalij vodom i kuvaj na tihoj vatri oko 2 sata.'],
  },
  {
    name: 'Musaka',
    emoji: '🥘',
    mealTypes: ['Ručak', 'Večera'],
    dishType: 'Glavno jelo',
    servings: 4,
    minutes: 75,
    ingredients: [['Krompir', 1, 'kg'], ['Mleveno meso', 500, 'g'], ['Crni luk', 1, 'kom'], ['Jaja', 2, 'kom'], ['Mleko', 200, 'ml'], ['Ulje', 3, 'kašika'], ['So', 1, 'kašičica']],
    steps: ['Krompir oljušti i iseci na kolutove.', 'Proprži luk i meso, posoli.', 'U pleh slaži krompir i meso u redovima.', 'Prelij umućenim jajima sa mlekom i peci 45 minuta na 200 °C.'],
  },
  {
    name: 'Pasta bolonjeze',
    emoji: '🍝',
    mealTypes: ['Ručak', 'Večera'],
    dishType: 'Glavno jelo',
    servings: 4,
    minutes: 40,
    ingredients: [['Špageti', 500, 'g'], ['Mleveno meso', 400, 'g'], ['Pelat', 1, 'konzerva'], ['Crni luk', 1, 'kom'], ['Beli luk', 2, 'čen'], ['Parmezan', 50, 'g'], ['Maslinovo ulje', 2, 'kašika']],
    steps: ['Na ulju proprži luk i beli luk, dodaj meso.', 'Dodaj pelat i kuvaj sos 20 minuta.', 'Skuvaj špagete u slanoj vodi.', 'Pomešaj sa sosom i pospi parmezanom.'],
  },
  {
    name: 'Pohovana piletina',
    emoji: '🍗',
    mealTypes: ['Ručak', 'Večera'],
    dishType: 'Glavno jelo',
    servings: 4,
    minutes: 40,
    ingredients: [['Pileći file', 600, 'g'], ['Jaja', 2, 'kom'], ['Brašno', 100, 'g'], ['Prezle', 150, 'g'], ['Ulje', 200, 'ml'], ['So', 1, 'kašičica']],
    steps: ['File iseci na šnicle, istanjiraj i posoli.', 'Uvaljaj u brašno, jaja pa prezle.', 'Prži u vrelom ulju sa obe strane dok ne porumeni.'],
  },
  {
    name: 'Riblja čorba',
    emoji: '🐟',
    mealTypes: ['Ručak'],
    dishType: 'Čorba',
    servings: 4,
    minutes: 60,
    ingredients: [['Riba', 1, 'kg'], ['Crni luk', 2, 'kom'], ['Šargarepa', 1, 'kom'], ['Paradajz pire', 200, 'ml'], ['Aleva paprika', 1, 'kašičica'], ['So', 1, 'kašičica']],
    steps: ['Luk i šargarepu iseckaj i kuvaj u vodi 20 minuta.', 'Dodaj ribu, paradajz pire i alevu papriku.', 'Kuvaj na tihoj vatri 30 minuta. Posoli.'],
  },
  {
    name: 'Pileća supa',
    emoji: '🍲',
    mealTypes: ['Ručak'],
    dishType: 'Čorba',
    servings: 4,
    minutes: 90,
    ingredients: [['Piletina', 500, 'g'], ['Šargarepa', 2, 'kom'], ['Celer', 1, 'kom'], ['Peršun', 1, 'kom'], ['Rezanci', 100, 'g'], ['So', 1, 'kašičica']],
    steps: ['Piletinu i povrće stavi u hladnu vodu i kuvaj na tihoj vatri sat vremena.', 'Procedi supu, meso i povrće iseci.', 'U supu ubaci rezance i kuvaj 5 minuta.'],
  },
  {
    name: 'Đuveč sa piletinom',
    emoji: '🥘',
    mealTypes: ['Ručak'],
    dishType: 'Glavno jelo',
    servings: 4,
    minutes: 70,
    ingredients: [['Pileći batak', 1, 'kg'], ['Pirinač', 200, 'g'], ['Paprika', 2, 'kom'], ['Paradajz', 3, 'kom'], ['Crni luk', 1, 'kom'], ['Ulje', 3, 'kašika']],
    steps: ['Proprži luk i papriku, dodaj pirinač.', 'Prebaci u pleh, poređaj piletinu i paradajz.', 'Nalij vodom i peci sat vremena na 200 °C.'],
  },
  {
    name: 'Grčka salata',
    emoji: '🥗',
    mealTypes: ['Večera'],
    dishType: 'Salata',
    servings: 2,
    minutes: 15,
    ingredients: [['Paradajz', 2, 'kom'], ['Krastavac', 1, 'kom'], ['Feta', 150, 'g'], ['Masline', 50, 'g'], ['Crni luk', 1, 'kom'], ['Maslinovo ulje', 2, 'kašika']],
    steps: ['Iseci povrće na krupne kocke.', 'Dodaj masline i fetu.', 'Prelij maslinovim uljem i posoli.'],
  },
  {
    name: 'Šopska salata',
    emoji: '🥗',
    mealTypes: ['Ručak', 'Večera'],
    dishType: 'Salata',
    servings: 4,
    minutes: 15,
    ingredients: [['Paradajz', 3, 'kom'], ['Krastavac', 1, 'kom'], ['Paprika', 1, 'kom'], ['Crni luk', 1, 'kom'], ['Sir', 150, 'g']],
    steps: ['Iseckaj povrće sitno.', 'Posoli i pomešaj.', 'Odozgo izrendaj sir.'],
  },
  {
    name: 'Palačinke',
    emoji: '🥞',
    mealTypes: ['Doručak', 'Desert'],
    dishType: 'Slatko',
    servings: 4,
    minutes: 30,
    ingredients: [['Brašno', 250, 'g'], ['Mleko', 500, 'ml'], ['Jaja', 2, 'kom'], ['Ulje', 2, 'kašika'], ['Šećer', 1, 'kašika']],
    steps: ['Umuti jaja, mleko i brašno u glatku smesu, dodaj ulje.', 'Peci tanke palačinke u tiganju.', 'Fil po želji: džem, eurokrem, sir.'],
  },
  {
    name: 'Kajgana',
    emoji: '🍳',
    mealTypes: ['Doručak'],
    dishType: 'Glavno jelo',
    servings: 2,
    minutes: 10,
    ingredients: [['Jaja', 4, 'kom'], ['Puter', 20, 'g'], ['So', 1, 'kašičica'], ['Hleb', 1, 'kom']],
    steps: ['Umuti jaja i posoli.', 'Na puteru peci na tihoj vatri uz mešanje.', 'Služi sa hlebom.'],
  },
  {
    name: 'Ovsena kaša',
    emoji: '🥣',
    mealTypes: ['Doručak'],
    dishType: 'Slatko',
    servings: 2,
    minutes: 10,
    ingredients: [['Ovsene pahuljice', 100, 'g'], ['Mleko', 400, 'ml'], ['Banana', 1, 'kom'], ['Med', 1, 'kašika']],
    steps: ['Kuvaj pahuljice u mleku 5 minuta uz mešanje.', 'Dodaj iseckanu bananu i med.'],
  },
  {
    name: 'Punjene paprike',
    emoji: '🫑',
    mealTypes: ['Ručak'],
    dishType: 'Glavno jelo',
    servings: 4,
    minutes: 90,
    ingredients: [['Paprika', 8, 'kom'], ['Mleveno meso', 500, 'g'], ['Pirinač', 100, 'g'], ['Crni luk', 1, 'kom'], ['Paradajz pire', 500, 'ml']],
    steps: ['Proprži luk, dodaj meso i pirinač.', 'Napuni paprike filom.', 'Složi u šerpu, prelij paradajz pireom i vodom.', 'Kuvaj na tihoj vatri sat vremena.'],
  },
  {
    name: 'Pljeskavica',
    emoji: '🍔',
    mealTypes: ['Ručak', 'Večera'],
    dishType: 'Glavno jelo',
    servings: 4,
    minutes: 30,
    ingredients: [['Mleveno meso', 800, 'g'], ['Crni luk', 1, 'kom'], ['So', 1, 'kašičica'], ['Lepinja', 4, 'kom']],
    steps: ['Meso posoli i umesi sa sitno seckanim lukom.', 'Oblikuj pljeskavice.', 'Peci na roštilju ili tiganju po 5 minuta sa svake strane.'],
  },
  {
    name: 'Gibanica',
    emoji: '🥧',
    mealTypes: ['Doručak', 'Užina'],
    dishType: 'Pečivo',
    servings: 6,
    minutes: 60,
    ingredients: [['Kore za pitu', 1, 'pakovanje'], ['Sir', 500, 'g'], ['Jaja', 4, 'kom'], ['Kisela pavlaka', 200, 'g'], ['Ulje', 100, 'ml']],
    steps: ['Umuti jaja, sir i pavlaku.', 'Kore premazuj uljem i filom, pa ih slaži u pleh.', 'Peci 40 minuta na 200 °C.'],
  },
];

export function starterToRecipeInput(starter: Starter): CreateRecipeInput {
  return {
    name: starter.name,
    emoji: starter.emoji,
    baseServings: starter.servings,
    prepTimeMinutes: starter.minutes,
    mealTypes: starter.mealTypes,
    dishType: starter.dishType,
    steps: starter.steps,
    ingredients: starter.ingredients.map(([rawName, quantity, unit]) => ({ rawName, quantity, unit })),
  };
}

/** The first few the family most likely cooks; preselected on the starter screen. */
export const DEFAULT_STARTERS = ['Pasulj sa kobasicom', 'Sarma', 'Musaka', 'Palačinke'];
