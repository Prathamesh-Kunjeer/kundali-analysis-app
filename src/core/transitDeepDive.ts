// ============================================================
//  TRANSIT DEEP DIVE ENGINE — Live Vedic Gochar Synthesis
//  Evaluates currently transiting planets against the user's natal chart
//  across 4 classical Vedic dimensions:
//  1. House from Natal Moon (Chandra Lagna — Primary BPHS Gochar Rule)
//  2. House from Natal Lagna (Activated Life Area)
//  3. Transit-to-Natal Conjunctions & Parashari Drishtis
//  4. Transit Dignity, Speed Tier & Karmic Cycles (Sade Sati, Dhaiya)
// ============================================================

import type {
  Planet, Sign, Dignity, KundaliChart, BirthData
} from './models';
import { calculateKundali } from './calculator';
import { PLANET_LABELS } from './constants';

export type PlanetName =
  | 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter'
  | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';

export const ALL_NINE_PLANETS: PlanetName[] = [
  'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter',
  'Venus', 'Saturn', 'Rahu', 'Ketu'
];

export const MAJOR_PLANETS: PlanetName[] = ['Saturn', 'Jupiter', 'Rahu', 'Ketu'];
export const FAST_PLANETS: PlanetName[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Venus'];

export type TransitSpeedTier = 'Major Cycle' | 'Short-Term Trigger';

export interface TransitHit {
  type: 'conjunction' | 'transit_aspect' | 'natal_aspect';
  planet: Planet;
  isSupportive: boolean;
  title: string;
  description: string;
}

export interface TransitEffectItem {
  area: string;
  effect: string;
  gocharReason: string;
}

export interface TransitBalanceAnalysis {
  planet: PlanetName;
  transitSign: Sign;
  transitDegreeStr: string;
  transitDignity: Dignity;
  transitDignityDisplay: string;
  isRetrograde: boolean;
  speedTier: TransitSpeedTier;
  speedTierLabel: string;
  houseFromLagna: number;
  houseFromLagnaTitle: string;
  houseFromMoon: number;
  isBeneficFromMoon: boolean;
  sadeSatiStatus?: {
    isSadeSati: boolean;
    phase?: 'rising' | 'peak' | 'setting';
    title: string;
    description: string;
  };
  dhaiyaStatus?: {
    isDhaiya: boolean;
    type?: 'kantaka' | 'ashtama';
    title: string;
    description: string;
  };
  overallTransitVerdict: 'Favorable' | 'Mixed' | 'Challenging';
  overallTransitVerdictLabel: string;
  supportiveEffects: TransitEffectItem[];
  cautionaryEffects: TransitEffectItem[];
  natalHits: TransitHit[];
  summary: string;
}

// ─── Classical BPHS / Phaladeepika Benefic Houses from Moon ───────────────────
// These houses produce positive Gochar results when counted from Chandra Lagna.
export const GOCHAR_BENEFIC_HOUSES: Record<PlanetName, number[]> = {
  Sun: [3, 6, 10, 11],
  Moon: [1, 3, 6, 7, 10, 11],
  Mars: [3, 6, 11],
  Mercury: [2, 4, 6, 8, 10, 11],
  Jupiter: [2, 5, 7, 9, 11],
  Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12],
  Saturn: [3, 6, 11],
  Rahu: [3, 6, 11],
  Ketu: [3, 6, 11],
};

// ─── Human-Readable Display Mappings ──────────────────────────────────────────

const DIGNITY_DISPLAY_EN: Record<Dignity, string> = {
  Exalted: 'Exalted (Uchha)',
  Moolatrikona: 'Moolatrikona',
  OwnSign: 'Own Sign (Swakshetra)',
  GreatFriend: 'Great Friend Sign',
  Friend: 'Friendly Sign',
  Neutral: 'Neutral Sign',
  Enemy: 'Enemy Sign',
  GreatEnemy: 'Bitter Enemy Sign',
  Debilitated: 'Debilitated (Neecha)',
};

const DIGNITY_DISPLAY_MR: Record<Dignity, string> = {
  Exalted: 'उच्च रास',
  Moolatrikona: 'मूलत्रिकोण रास',
  OwnSign: 'स्वरास (स्वक्षेत्र)',
  GreatFriend: 'अधिमित्र रास',
  Friend: 'मित्र रास',
  Neutral: 'सम रास',
  Enemy: 'शत्रू रास',
  GreatEnemy: 'अधिशत्रू रास',
  Debilitated: 'नीच रास',
};

const PLANET_NAMES_MR: Record<Planet, string> = {
  Sun: 'सूर्य', Moon: 'चंद्र', Mars: 'मंगळ', Mercury: 'बुध',
  Jupiter: 'गुरू', Venus: 'शुक्र', Saturn: 'शनी', Rahu: 'राहू',
  Ketu: 'केतू', Ascendant: 'लग्न',
};

const HOUSE_DOMAINS_EN: Record<number, { title: string; desc: string }> = {
  1: { title: 'Self, Vitality & Identity', desc: 'physical vitality, self-confidence, personal image, and overall life direction' },
  2: { title: 'Wealth, Speech & Family Assets', desc: 'accumulated financial assets, verbal articulation, and domestic support' },
  3: { title: 'Courage, Enterprise & Siblings', desc: 'courage, entrepreneurial ventures, communication, and sibling rapport' },
  4: { title: 'Home, Inner Peace & Vehicles', desc: 'domestic stability, maternal bond, emotional peace, and property ownership' },
  5: { title: 'Intellect, Children & Speculation', desc: 'creative intelligence, academic brilliance, progeny, and past merit' },
  6: { title: 'Work Routine, Health & Competition', desc: 'daily work performance, overcoming rivals, debt elimination, and immunity' },
  7: { title: 'Partnerships, Marriage & Business', desc: 'marital harmony, contractual alliances, negotiations, and social ties' },
  8: { title: 'Transformation, Longevity & Research', desc: 'sudden transformations, research abilities, unearned wealth, and inner resilience' },
  9: { title: 'Higher Wisdom, Fortune & Dharma', desc: 'philosophical guidance, father figure, fortunate breakthroughs, and ethics' },
  10: { title: 'Career, Authority & Public Standing', desc: 'professional leadership, public reputation, executive recognition, and career success' },
  11: { title: 'Income, Gains & Network Circles', desc: 'cashflow growth, achievement of long-term goals, and elite social networks' },
  12: { title: 'Spiritual Peace, Foreign Lands & Expenses', desc: 'spiritual liberation, foreign relocation, meditation, and expenditure management' },
};

const HOUSE_DOMAINS_MR: Record<number, { title: string; desc: string }> = {
  1: { title: 'आरोग्य, व्यक्तिमत्त्व व जीवनदिशा', desc: 'शारीरिक ऊर्जा, आत्मविश्वास, व्यक्तिमत्त्व आणि एकंदर जीवनप्रवास' },
  2: { title: 'संपत्ती, वाणी व कौटुंबिक सौख्य', desc: 'साठवलेले धन, प्रभावी वाणी आणि कुटुंबाचा पाठिंबा' },
  3: { title: 'धैर्य, पराक्रम व भावंडं', desc: 'साहस, व्यावसायिक उपक्रम, संवाद आणि भावंडांचे सहकार्य' },
  4: { title: 'गृहसौख्य, आई व मानसिक शांती', desc: 'कौटुंबिक स्थैर्य, मातृसौख्य, मानसिक समाधान आणि स्थावर मालमत्ता' },
  5: { title: 'बुद्धिमत्ता, संतती व सर्जनशीलता', desc: 'तल्लख बुद्धी, उच्च शिक्षण, संततीसुख आणि पूर्वपुण्याईचे फळ' },
  6: { title: 'नोकरी, आरोग्य व स्पर्धा विजय', desc: 'दैनंदिन कार्यक्षमता, शत्रू व कर्जावर मात आणि आरोग्य प्रतिकारशक्ती' },
  7: { title: 'विवाह, भागीदारी व नातेसंबंध', desc: 'वैवाहिक सौख्य, व्यावसायिक भागीदारी आणि जनसंपर्क' },
  8: { title: 'गूढ ज्ञान, परिवर्तन व आयुष्य', desc: 'अपेक्षित बदल, गुप्त विद्या/संशोधन आणि आंतरिक सामर्थ्य' },
  9: { title: 'भाग्य, उच्च ज्ञान व धर्म', desc: 'भाग्योदय, वडिलांचे मार्गदर्शन, धर्म व नैतिक आचरण' },
  10: { title: 'करिअर, अधिकार व सामाजिक प्रतिष्ठा', desc: 'व्यावसायिक नेतृत्व, शासकीय सन्मान, पदोन्नती आणि लोकमान्यता' },
  11: { title: 'उत्पन्न, लाभ व मित्रपरिवार', desc: 'नियमित आर्थिक आवक, महत्त्वाकांक्षापूर्ती आणि मोठ्या लोकांचे सहकार्य' },
  12: { title: 'अध्यात्म, परदेश गमन व खर्च', desc: 'अध्यात्मिक प्रगती, परदेश संबंध, ध्यान आणि खर्चावरील नियंत्रण' },
};

// ─── Classical Parashari Drishti Offsets ──────────────────────────────────────
const PARASHARI_ASPECT_OFFSETS: Record<PlanetName, number[]> = {
  Sun: [7],
  Moon: [7],
  Mars: [4, 7, 8],
  Mercury: [7],
  Jupiter: [5, 7, 9],
  Venus: [7],
  Saturn: [3, 7, 10],
  Rahu: [5, 7, 9],
  Ketu: [5, 7, 9],
};

// ─── Helper: Generate Real-Time Transit Chart from Natal Coordinates ───────────
export function getLiveTransitChart(natalChart: KundaliChart, date: Date = new Date()): KundaliChart {
  const tz = natalChart.birthData.timezone;
  // Convert the exact UTC instant into the target timezone's wall-clock components
  // using UTC getters so results are 100% invariant to the viewer's browser timezone.
  const shifted = new Date(date.getTime() + tz * 3600 * 1000);
  const transitBirthData: BirthData = {
    name: 'Current Transit Sky',
    gender: natalChart.birthData.gender,
    dob: `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`,
    tob: `${String(shifted.getUTCHours()).padStart(2, '0')}:${String(shifted.getUTCMinutes()).padStart(2, '0')}`,
    latitude: natalChart.birthData.latitude,
    longitude: natalChart.birthData.longitude,
    timezone: tz,
    cityName: natalChart.birthData.cityName,
    country: natalChart.birthData.country,
  };
  return calculateKundali(transitBirthData);
}

function getOrdinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// ─── Core Analyzer: analyzeTransitBalance ─────────────────────────────────────
export function analyzeTransitBalance(
  planet: PlanetName | Planet,
  natalChart: KundaliChart,
  transitChart: KundaliChart,
  language: 'en' | 'mr' = 'en'
): TransitBalanceAnalysis {
  const pName = planet as PlanetName;
  const transitPos = transitChart.planets[pName];
  if (!transitPos) {
    throw new Error(`Transit position for ${planet} not found in transit chart.`);
  }

  const isMr = language === 'mr';
  const natalMoon = natalChart.planets.Moon;
  const natalMoonSignIdx = natalMoon.signIndex;
  const natalLagnaSignIdx = natalChart.ascendant.signIndex;
  const transitSignIdx = transitPos.signIndex;

  // 1. Calculate Houses from Moon and Lagna
  const houseFromMoon = ((transitSignIdx - natalMoonSignIdx + 12) % 12) + 1;
  const houseFromLagna = ((transitSignIdx - natalLagnaSignIdx + 12) % 12) + 1;

  const isBeneficFromMoon = GOCHAR_BENEFIC_HOUSES[pName].includes(houseFromMoon);

  // 2. Speed Tier
  const isMajor = MAJOR_PLANETS.includes(pName);
  const speedTier: TransitSpeedTier = isMajor ? 'Major Cycle' : 'Short-Term Trigger';
  const speedTierLabel = isMr
    ? (isMajor ? 'दीर्घकालीन महागोचर (१ ते २.५ वर्षे)' : 'अल्पकालीन गोचर (काही दिवस ते महिने)')
    : (isMajor ? 'Major Karmic Cycle (1 to 2.5 Years)' : 'Short-Term Trigger (Days to Weeks)');

  // 3. Transit Dignity & Formatting
  const dignity = transitPos.dignity;
  const dignityDisplay = isMr ? DIGNITY_DISPLAY_MR[dignity] : DIGNITY_DISPLAY_EN[dignity];
  const degD = Math.floor(transitPos.degreeInSign);
  const degM = Math.floor((transitPos.degreeInSign - degD) * 60);
  const transitDegreeStr = `${degD}° ${String(degM).padStart(2, '0')}' in ${transitPos.sign}`;

  const houseDomainLagna = isMr ? HOUSE_DOMAINS_MR[houseFromLagna] : HOUSE_DOMAINS_EN[houseFromLagna];
  const houseFromLagnaTitle = houseDomainLagna?.title ?? `House ${houseFromLagna}`;

  // 4. Special Saturn Cycles (Sade Sati & Dhaiya)
  let sadeSatiStatus: TransitBalanceAnalysis['sadeSatiStatus'] = undefined;
  let dhaiyaStatus: TransitBalanceAnalysis['dhaiyaStatus'] = undefined;

  if (pName === 'Saturn') {
    if (houseFromMoon === 12) {
      sadeSatiStatus = {
        isSadeSati: true,
        phase: 'rising',
        title: isMr ? 'साडेसातीचा पहिला टप्पा (आरंभ)' : 'Sade Sati Phase 1 (Rising)',
        description: isMr
          ? 'शनी चंद्रापासून १२ व्या भावात आहे. अनपेक्षित खर्च, प्रवास, मानसिक अस्वस्थता आणि जुन्या गोष्टी सोडून देण्याचा हा काळ आहे.'
          : 'Transiting 12th from Natal Moon. Triggers financial restructuring, increased expenditures, foreign connections, and emotional re-alignment.',
      };
    } else if (houseFromMoon === 1) {
      sadeSatiStatus = {
        isSadeSati: true,
        phase: 'peak',
        title: isMr ? 'साडेसातीचा मुख्य टप्पा (जन्म शनी)' : 'Sade Sati Phase 2 (Peak / Janma Shani)',
        description: isMr
          ? 'शनी थेट जन्मचंद्रावरून भ्रमण करत आहे. मानसिक दबाव, आरोग्याकडे लक्ष देण्याची गरज आणि संयमाची कठोर परीक्षा.'
          : 'Transiting directly over Natal Moon. Core testing period demanding strict emotional discipline, physical self-care, and intense patience.',
      };
    } else if (houseFromMoon === 2) {
      sadeSatiStatus = {
        isSadeSati: true,
        phase: 'setting',
        title: isMr ? 'साडेसातीचा शेवटचा टप्पा (उतरती साडेसाती)' : 'Sade Sati Phase 3 (Setting)',
        description: isMr
          ? 'शनी चंद्रापासून २ ऱ्या भावात आहे. कौटुंबिक जबाबदाऱ्या, आर्थिक नियोजन आणि हळूहळू स्थैर्य मिळण्याचा काळ.'
          : 'Transiting 2nd from Natal Moon. Focus moves to family commitments, speech caution, wealth preservation, and emergence into long-term stability.',
      };
    } else if (houseFromMoon === 4) {
      dhaiyaStatus = {
        isDhaiya: true,
        type: 'kantaka',
        title: isMr ? 'कंटक शनी / अर्ध-अष्टम अढैय्या (४ था भाव)' : 'Kantaka Shani / Ardhashtama Dhaiya (4th from Moon)',
        description: isMr
          ? 'शनी चंद्रापासून ४ थ्या भावात आहे. कौटुंबिक शांततेत व्यत्यय, घरासंबंधी जबाबदाऱ्या आणि मानसिक विश्रांतीची कमतरता.'
          : 'Transiting 4th from Natal Moon. Impacts domestic peace, maternal concerns, real estate dealings, and emotional tranquility.',
      };
    } else if (houseFromMoon === 8) {
      dhaiyaStatus = {
        isDhaiya: true,
        type: 'ashtama',
        title: isMr ? 'अष्टम शनी अढैय्या (८ वा भाव)' : 'Ashtama Shani Dhaiya (8th from Moon)',
        description: isMr
          ? 'शनी चंद्रापासून ८ व्या भावात आहे. अत्यंत संवेदनशील काळ; कामात अनपेक्षित अडथळे, अचानक फेरबदल आणि संयम व नैतिकतेची गरज.'
          : 'Transiting 8th from Natal Moon. Highly sensitive karmic transit; brings sudden operational shifts, demanding ethical diligence and endurance.',
      };
    }
  }

  // 5. Transit-to-Natal Direct Conjunctions & Drishtis
  const natalHits: TransitHit[] = [];

  // A. Conjunctions with Natal Planets
  for (const nName of ALL_NINE_PLANETS) {
    const nPos = natalChart.planets[nName];
    if (nPos && nPos.signIndex === transitSignIdx) {
      const isBeneficNatal = ['Jupiter', 'Venus'].includes(nName);
      const isBeneficTransit = ['Jupiter', 'Venus'].includes(pName);
      const isSupportive = isBeneficTransit || (isBeneficNatal && !['Rahu', 'Ketu'].includes(pName));

      let title = '';
      let desc = '';

      if (isMr) {
        title = `जन्मकालीन ${PLANET_NAMES_MR[nName]} वरून थेट गोचर (युती)`;
        desc = isSupportive
          ? `गोचर ${PLANET_NAMES_MR[pName]} थेट तुमच्या जन्मकुंडलीतील ${PLANET_NAMES_MR[nName]} वरून भ्रमण करत असून दोन्ही ग्रहांचे शुभ परिणाम तीव्रतेने सक्रिय झाले आहेत.`
          : `गोचर ${PLANET_NAMES_MR[pName]} थेट तुमच्या जन्मकुंडलीतील ${PLANET_NAMES_MR[nName]} वरून भ्रमण करत असून मानसिक किंवा व्यावहारिक सावधगिरीची गरज दर्शवते.`;
      } else {
        title = `Conjoining Natal ${PLANET_LABELS[nName].english}`;
        desc = isSupportive
          ? `Transiting ${PLANET_LABELS[pName].english} directly crosses your birth chart's ${PLANET_LABELS[nName].english} in ${transitPos.sign}, harmoniously activating vital life themes.`
          : `Transiting ${PLANET_LABELS[pName].english} directly crosses your birth chart's ${PLANET_LABELS[nName].english} in ${transitPos.sign}, triggering friction and karmic realignment.`;
      }

      natalHits.push({
        type: 'conjunction',
        planet: nName,
        isSupportive,
        title,
        description: desc,
      });
    }
  }

  // B. Transit Parashari Drishtis casting onto Natal Planets
  const aspectOffsets = PARASHARI_ASPECT_OFFSETS[pName] || [7];
  for (const offset of aspectOffsets) {
    const targetSignIdx = (transitSignIdx + offset - 1) % 12;
    for (const nName of ALL_NINE_PLANETS) {
      const nPos = natalChart.planets[nName];
      if (nPos && nPos.signIndex === targetSignIdx) {
        const isSupportive = ['Jupiter', 'Venus'].includes(pName) ||
          (['Mercury', 'Moon'].includes(pName) && !['Rahu', 'Ketu', 'Saturn'].includes(nName));

        let title = '';
        let desc = '';

        if (isMr) {
          title = `जन्मकालीन ${PLANET_NAMES_MR[nName]} वर ${offset}वी दृष्टी`;
          desc = isSupportive
            ? `गोचर ${PLANET_NAMES_MR[pName]} ची ${offset}वी पराशरी दृष्टी तुमच्या जन्मकालीन ${PLANET_NAMES_MR[nName]} वर पडत असून अनुकूल संधी व बळ प्रदान करते.`
            : `गोचर ${PLANET_NAMES_MR[pName]} ची ${offset}वी दृष्टी जन्मकालीन ${PLANET_NAMES_MR[nName]} वर पडत असून संयम व जागरूकतेची आवश्यकता दर्शवते.`;
        } else {
          title = `Casting ${getOrdinal(offset)} Drishti onto Natal ${PLANET_LABELS[nName].english}`;
          desc = isSupportive
            ? `Transiting ${PLANET_LABELS[pName].english} projects its ${getOrdinal(offset)} Parashari aspect directly onto your natal ${PLANET_LABELS[nName].english} in ${nPos.sign}, providing elevation and positive catalysts.`
            : `Transiting ${PLANET_LABELS[pName].english} casts its ${getOrdinal(offset)} Parashari aspect onto your natal ${PLANET_LABELS[nName].english} in ${nPos.sign}, creating friction and demanding measured responses.`;
        }

        natalHits.push({
          type: 'transit_aspect',
          planet: nName,
          isSupportive,
          title,
          description: desc,
        });
      }
    }
  }

  // C. Natal Planets casting Drishti back onto current transit house
  for (const nName of ALL_NINE_PLANETS) {
    const nPos = natalChart.planets[nName];
    if (!nPos) continue;
    const nOffsets = PARASHARI_ASPECT_OFFSETS[nName] || [7];
    for (const nOffset of nOffsets) {
      const nTargetSignIdx = (nPos.signIndex + nOffset - 1) % 12;
      if (nTargetSignIdx === transitSignIdx) {
        const isSupportive = ['Jupiter', 'Venus'].includes(nName);
        let title = '';
        let desc = '';

        if (isMr) {
          title = `जन्मकालीन ${PLANET_NAMES_MR[nName]} ची या गोचरावर ${nOffset}वी दृष्टी`;
          desc = isSupportive
            ? `तुमच्या जन्मकुंडलीतील ${PLANET_NAMES_MR[nName]} ची शुभ/संरक्षक दृष्टी सध्याच्या ${PLANET_NAMES_MR[pName]} गोचरावर पडत आहे.`
            : `तुमच्या जन्मकुंडलीतील ${PLANET_NAMES_MR[nName]} ची आव्हानात्मक दृष्टी सध्याच्या ${PLANET_NAMES_MR[pName]} गोचरावर पडत असून संयम आवश्यक आहे.`;
        } else {
          title = `Receiving Natal ${PLANET_LABELS[nName].english}'s ${getOrdinal(nOffset)} Drishti`;
          desc = isSupportive
            ? `Your natal ${PLANET_LABELS[nName].english} casts a protective, elevating aspect from ${nPos.sign} onto transiting ${PLANET_LABELS[pName].english}.`
            : `Your natal ${PLANET_LABELS[nName].english} casts a pressuring aspect from ${nPos.sign} onto transiting ${PLANET_LABELS[pName].english}, demanding disciplined management.`;
        }

        natalHits.push({
          type: 'natal_aspect',
          planet: nName,
          isSupportive,
          title,
          description: desc,
        });
      }
    }
  }

  // 6. Synthesize Two Structured Lists (Supportive vs. Cautionary)
  const supportiveEffects: TransitEffectItem[] = [];
  const cautionaryEffects: TransitEffectItem[] = [];

const CLASSICAL_MOON_THEMES: Record<PlanetName, Record<number, { en: string; mr: string }>> = {
  Sun: {
    3: { en: 'Courage, victory over hurdles, leadership confidence, and recognition', mr: 'धैर्य, संकटांवर मात, उच्च मनोबल आणि सन्मान' },
    6: { en: 'Triumph over competitors, debt reduction, and robust physical stamina', mr: 'प्रतिस्पर्ध्यांवर विजय, कर्जमुक्ती आणि उत्तम आरोग्य' },
    10: { en: 'Executive authority, public status, and professional promotion', mr: 'अधिकारयोग, पदोन्नती, सामाजिक प्रतिष्ठा आणि कार्यक्षेत्रात यश' },
    11: { en: 'Financial influx, achievement of cherished goals, and honor', mr: 'धनलाभ, महत्त्वाकांक्षांची पूर्तता आणि सामाजिक सन्मान' },
  },
  Moon: {
    1: { en: 'Sensory comforts, emotional nourishment, and public goodwill', mr: 'मानसिक प्रसन्नता, जनसंपर्क, आणि उत्तम भोजन-सुख' },
    3: { en: 'Joyful enterprise, fraternal support, and courageous optimism', mr: 'नवीन उपक्रम, भावंडांचे सहकार्य आणि उत्साही वातावरण' },
    6: { en: 'Overcoming mental obstacles, robust vitality, and relief', mr: 'मानसिक अडथळ्यांवर मात, आरोग्यसुधारणा आणि दिलासा' },
    7: { en: 'Marital contentment, pleasant partnerships, and social charm', mr: 'वैवाहिक सुसंवाद, आनंददायी भागीदारी आणि आकर्षण' },
    10: { en: 'Fruitful ventures, professional esteem, and community respect', mr: 'कामात यश, समाजमान्यता आणि उद्दिष्टपूर्ती' },
    11: { en: 'Inflow of joy, social celebrations, and financial fulfillment', mr: 'आनंद, मित्रपरिवाराचे सहकार्य आणि आर्थिक लाभ' },
  },
  Mars: {
    3: { en: 'Dynamic initiative, decisive victory over hurdles, and bold drive', mr: 'साहसी निर्णय, प्रतिस्पर्ध्यांवर मात आणि प्रचंड ऊर्जा' },
    6: { en: 'Decisive destruction of debts and rivals, strong endurance', mr: 'शत्रूंचा पाडाव, कर्जमुक्ती आणि दांडगी सहनशक्ती' },
    11: { en: 'Tangible asset accumulation, real estate gains, and command', mr: 'स्थावर मालमत्ता लाभ, मोठी आर्थिक प्रगती आणि अधिकार' },
  },
  Mercury: {
    2: { en: 'Financial expansion through intellectual eloquence and trade', mr: 'बुद्धिमत्ता व वक्तृत्वाने धनलाभ, व्यापारात वृद्धी' },
    4: { en: 'Academic brilliance, cordial relatives, and peaceful domesticity', mr: 'बौद्धिक यश, गृहसौख्य आणि आप्तेष्टांचे सहकार्य' },
    6: { en: 'Analytical mastery, legal/competitive success, and sharp logic', mr: 'तर्कशुद्ध निर्णय, कामात यश आणि वादविवादात विजय' },
    8: { en: 'Unexpected insights, financial recovery, and joy through learning', mr: 'अनपेक्षित धनलाभ, गूढ ज्ञान आणि मानसिक दिलासा' },
    10: { en: 'Commercial breakthroughs, professional negotiations, and acclaim', mr: 'व्यावसायिक करार, करिअरमध्ये प्रगती आणि लोकमान्यता' },
    11: { en: 'Multiple revenue streams, successful network collaborations', mr: 'विविध मार्गांनी लाभ, मित्रमंडळींकडून सहकार्य' },
  },
  Jupiter: {
    2: { en: 'Wealth accumulation, family expansion, sweet speech, and ethical prosperity', mr: 'धनसंचय, कौटुंबिक सौख्य, गोड वाणी आणि समृद्धी' },
    5: { en: 'Creative intellect, divine blessings, academic laurels, and progeny joy', mr: 'तल्लख बुद्धी, संततीसुख, भाग्योदय आणि दैवी कृपा' },
    7: { en: 'Auspicious partnerships, marital contentment, and public goodwill', mr: 'वैवाहिक सुख, व्यावसायिक भागीदारीत भरभराट आणि आदर' },
    9: { en: 'Spiritual illumination, fortunate breakthroughs, and fatherly grace', mr: 'भाग्योदय, धार्मिक प्रवास, उच्च ज्ञान आणि भाग्याची साथ' },
    11: { en: 'Peak financial abundance, wish fulfillment, and elite mentors', mr: 'सर्वोच्च आर्थिक लाभ, इच्छापूर्ती आणि उच्च मार्गदर्शकांचे सहकार्य' },
  },
  Venus: {
    1: { en: 'Personal charisma, romantic harmony, aesthetic elegance, and popularity', mr: 'आकर्षक व्यक्तिमत्त्व, वैवाहिक सौख्य आणि आनंद' },
    2: { en: 'Financial gains, fine jewellery, luxury acquisitions, and domestic joy', mr: 'धनवृद्धी, मौल्यवान वस्तूंचा लाभ आणि कुटुंबसुख' },
    3: { en: 'Artistic creativity, creative ventures, and cordial social rapport', mr: 'कलात्मक यश, नवीन उपक्रम आणि सहकाऱ्यांचे प्रेम' },
    4: { en: 'Vehicle acquisition, luxurious home comforts, and peace of mind', mr: 'वाहनसुख, गृहसौख्य आणि भौतिक समृद्धी' },
    5: { en: 'Romantic delight, celebration with loved ones, and artistic brilliance', mr: 'उत्सव, कलात्मक यश आणि प्रेमात सफलता' },
    8: { en: 'Unexpected gifts, partner resources, and sensual comforts', mr: 'अनपेक्षित भेटवस्तू, जोडीदाराकडून लाभ आणि आराम' },
    9: { en: 'Auspicious ceremonies, travel, good fortune, and charitable joy', mr: 'आनंददायी प्रवास, भाग्योदय आणि धार्मिक कार्ये' },
    11: { en: 'Prosperous networking, artistic income, and celebration with friends', mr: 'मोठा आर्थिक लाभ, मित्रमंडळीत सन्मान आणि ऐश्वर्य' },
    12: { en: 'Sensory comforts, bedroom pleasures, and fruitful foreign travel', mr: 'उत्तम सुखसोयी, परदेशी लाभ आणि आनंदी खर्च' },
  },
  Saturn: {
    3: { en: 'Ironclad resilience, brave enterprise, and crushing of long-standing hurdles', mr: 'अभूतपूर्व चिकाटी, जुन्या अडथळ्यांवर मात आणि विजय' },
    6: { en: 'Total eradication of opposition, debt settlement, and disciplined stamina', mr: 'शत्रू व रोगांवर विजय, कडक शिस्त आणि शारीरिक क्षमता' },
    11: { en: 'Permanent wealth compounding, long-term investments, and solid authority', mr: 'स्थिर धनलाभ, दीर्घकालीन यश आणि अधिकार वृद्धी' },
  },
  Rahu: {
    3: { en: 'Audacious courage, technology/media breakthroughs, and smashing limitations', mr: 'धाडसी पावले, तांत्रिक यश आणि जुनी बंधने तोडणे' },
    6: { en: 'Decisive victory over hidden adversaries, strategic dominance, and immunity', mr: 'गुप्त शत्रूंवर विजय, स्पर्धात्मक वर्चस्व आणि प्रतिकारशक्ती' },
    11: { en: 'Unconventional windfalls, massive worldly ambition, and elite network reach', mr: 'अनपेक्षित मोठी आवक, महत्त्वाकांक्षापूर्ती आणि मोठा जनसंपर्क' },
  },
  Ketu: {
    3: { en: 'Fearless intuition, spiritual valour, and victory in deep research', mr: 'निर्भय अंतःप्रेरणा, अध्यात्मिक धैर्य आणि संशोधनात यश' },
    6: { en: 'Elimination of concealed problems, inner fortitude, and disease resistance', mr: 'अंतर्गत अडथळे दूर होणे, आंतरिक सामर्थ्य आणि प्रतिकारशक्ती' },
    11: { en: 'Sudden spiritual elevation, detached material gains, and peace of mind', mr: 'विनासायास लाभ, अध्यात्मिक प्रगती आणि चिंतामुक्ती' },
  },
};

  // A. Evaluation from Moon (Chandra Lagna)
  const classicalMoonDetail = CLASSICAL_MOON_THEMES[pName]?.[houseFromMoon];
  if (isBeneficFromMoon) {
    const reasonText = isMr
      ? `जन्मचंद्रापासून ${houseFromMoon} व्या शुभ भावातून गोचर (शास्त्रीय गोचर नियमानुसार अनुकूल)`
      : `Transiting the classical benefic ${getOrdinal(houseFromMoon)} house from Natal Moon (Chandra Lagna)`;

    const effectText = classicalMoonDetail
      ? (isMr ? `${PLANET_NAMES_MR[pName]} चे हे गोचर ${classicalMoonDetail.mr} यासाठी विशेष अनुकूल आहे.` : `Classic Phaladeepika results: promotes ${classicalMoonDetail.en}.`)
      : (isMr ? `${PLANET_NAMES_MR[pName]} चे चंद्रापासूनचे गोचर अनुकूल असल्याने मनोधैर्य वाढेल, कामात गती येईल आणि सहकार्य लाभेल.` : `Operating from a classically sanctioned favorable house from your Moon, reducing friction and delivering sustained progress.`);

    supportiveEffects.push({
      area: isMr ? `मानसिक प्रसन्नता व अनुकूलता (${houseFromMoon} वा भाव)` : `Favorable Lunar Momentum (${getOrdinal(houseFromMoon)} from Moon)`,
      effect: effectText,
      gocharReason: reasonText,
    });
  } else {
    const reasonText = isMr
      ? `जन्मचंद्रापासून ${houseFromMoon} व्या आव्हानात्मक भावातून गोचर`
      : `Transiting the challenging ${getOrdinal(houseFromMoon)} house from Natal Moon`;

    let cautionDesc = isMr
      ? `चंद्रापासूनचे हे स्थान मानसिक ताण, चिंता किंवा अपेक्षित कार्यात विलंबाचे संकेत देते. कोणताही महत्त्वाचा निर्णय शांततेने घ्यावा.`
      : `This transit position from Moon is prone to mental restlessness, unexpected delays, or emotional stress. Practice patience.`;

    if (pName === 'Saturn' && (sadeSatiStatus || dhaiyaStatus)) {
      cautionDesc = sadeSatiStatus?.description ?? dhaiyaStatus?.description ?? cautionDesc;
    }

    cautionaryEffects.push({
      area: isMr ? `भावनिक सतर्कता व संयम (${houseFromMoon} वा भाव)` : `Lunar Caution & Emotional Vigilance (${getOrdinal(houseFromMoon)} from Moon)`,
      effect: cautionDesc,
      gocharReason: reasonText,
    });
  }

  // B. Evaluation from Lagna (Life Area Activation)
  const lagnaDomain = isMr ? HOUSE_DOMAINS_MR[houseFromLagna] : HOUSE_DOMAINS_EN[houseFromLagna];
  const isHighDignity = ['Exalted', 'Moolatrikona', 'OwnSign', 'GreatFriend', 'Friend'].includes(dignity);

  if (isHighDignity || isBeneficFromMoon) {
    supportiveEffects.push({
      area: lagnaDomain?.title ?? (isMr ? `${houseFromLagna} वा भाव` : `House ${houseFromLagna}`),
      effect: isMr
        ? `सध्या हा ग्रह तुमच्या ${houseFromLagna} व्या भावातून भ्रमण करत असून ${lagnaDomain?.desc ?? 'या क्षेत्राला'} गती व ऊर्जा देत आहे.`
        : `Actively energizes your natal House ${houseFromLagna}, stimulating progress and tangible breakthroughs in ${lagnaDomain?.desc ?? 'this life sphere'}.`,
      gocharReason: isMr
        ? `जन्म लग्नावरून ${houseFromLagna} व्या भावात ${dignityDisplay} गोचर`
        : `Transiting natal House ${houseFromLagna} in ${dignityDisplay}`,
    });
  } else {
    cautionaryEffects.push({
      area: lagnaDomain?.title ?? (isMr ? `${houseFromLagna} वा भाव` : `House ${houseFromLagna}`),
      effect: isMr
        ? `${houseFromLagna} व्या भावाशी संबंधित विषयात काही अडथळे, सावधगिरी किंवा अधिक प्रयत्नांची गरज भासू शकते.`
        : `Matters of House ${houseFromLagna} (${lagnaDomain?.desc ?? 'this sphere'}) require calculated patience and avoidance of impulsive steps.`,
      gocharReason: isMr
        ? `जन्म लग्नावरून ${houseFromLagna} व्या भावात ${dignityDisplay} गोचर`
        : `Transiting natal House ${houseFromLagna} in ${dignityDisplay}`,
    });
  }

  // C. Special Saturn Cycles Impact
  if (sadeSatiStatus) {
    cautionaryEffects.push({
      area: sadeSatiStatus.title,
      effect: sadeSatiStatus.description,
      gocharReason: isMr
        ? `शनीचे चंद्रापासून ${houseFromMoon} व्या भावात गोचर (साडेसाती)`
        : `Saturn transiting House ${houseFromMoon} relative to Natal Moon`,
    });
  }

  if (dhaiyaStatus) {
    cautionaryEffects.push({
      area: dhaiyaStatus.title,
      effect: dhaiyaStatus.description,
      gocharReason: isMr
        ? `शनीचे चंद्रापासून ${houseFromMoon} व्या भावात गोचर (अढैय्या)`
        : `Saturn transiting House ${houseFromMoon} relative to Natal Moon`,
    });
  }

  // D. Natal Hits Impact
  for (const hit of natalHits) {
    if (hit.isSupportive) {
      supportiveEffects.push({
        area: hit.title,
        effect: hit.description,
        gocharReason: isMr ? 'गोचर व जन्मकालीन ग्रहांचा शुभ संबंध' : 'Supportive Transit-to-Natal geometric alignment',
      });
    } else {
      cautionaryEffects.push({
        area: hit.title,
        effect: hit.description,
        gocharReason: isMr ? 'गोचर व जन्मकालीन ग्रहांचा आव्हानात्मक संबंध' : 'Pressuring Transit-to-Natal geometric alignment',
      });
    }
  }

  // E. Non-Empty List Guarantees
  if (supportiveEffects.length === 0) {
    supportiveEffects.push({
      area: isMr ? 'कर्माधारित संयम व आत्मपरीक्षण' : 'Karmic Resilience & Prudence',
      effect: isMr
        ? 'हे गोचर कठोर असले तरी शिस्त, आत्मपरीक्षण आणि भविष्यासाठी भक्कम पाया रचण्याची उत्तम संधी देते.'
        : `While challenging, this transit demands self-mastery and realistic grounding, strengthening your long-term foundations.`,
      gocharReason: isMr ? 'कठीण गोचरामधून आत्मिक उन्नती' : 'Building endurance through transit discipline',
    });
  }

  if (cautionaryEffects.length === 0) {
    cautionaryEffects.push({
      area: isMr ? 'अतिआत्मविश्वास व दुर्लक्ष टाळणे' : 'Guarding Against Complacency',
      effect: isMr
        ? 'सध्याचे गोचर अत्यंत अनुकूल आहे; तरीही वेळेचा सदुपयोग करून आळस किंवा अतिआत्मविश्वास टाळणे हिताचे ठरेल.'
        : `Extremely favorable Gochar placement. The primary caution is avoiding complacency or taking current opportunities for granted.`,
      gocharReason: isMr ? 'अनुकूल गोचराचा योग्य वापर करणे' : 'Maximizing favorable Gochar window without overextending',
    });
  }

  // 7. Overall Verdict Calculation
  let overallTransitVerdict: 'Favorable' | 'Mixed' | 'Challenging' = 'Mixed';
  if (isBeneficFromMoon && isHighDignity && (!sadeSatiStatus && !dhaiyaStatus)) {
    overallTransitVerdict = 'Favorable';
  } else if (!isBeneficFromMoon && (sadeSatiStatus || dhaiyaStatus || dignity === 'Debilitated')) {
    overallTransitVerdict = 'Challenging';
  } else {
    overallTransitVerdict = 'Mixed';
  }

  const overallTransitVerdictLabel = isMr
    ? (overallTransitVerdict === 'Favorable' ? 'अत्यंत अनुकूल गोचर' : overallTransitVerdict === 'Challenging' ? 'सावधगिरीचे / आव्हानात्मक गोचर' : 'मिश्र फलदायी गोचर')
    : (overallTransitVerdict === 'Favorable' ? 'Predominantly Favorable Transit' : overallTransitVerdict === 'Challenging' ? 'Challenging / High-Caution Transit' : 'Mixed Transit Dynamics');

  // Summary narrative
  const pDisplay = isMr ? PLANET_NAMES_MR[pName] : PLANET_LABELS[pName].english;
  const summary = isMr
    ? `${pDisplay} सध्या ${transitPos.sign} राशीत (${transitDegreeStr}), ${dignityDisplay} स्थितीत आहे. हे गोचर तुमच्या जन्मचंद्रापासून ${houseFromMoon} व्या भावात आणि जन्मलग्नापासून ${houseFromLagna} व्या भावात चालू आहे. सध्या हे ${overallTransitVerdictLabel} म्हणून सक्रिय आहे.`
    : `${pDisplay} is currently transiting ${transitPos.sign} (${transitDegreeStr}) in ${dignityDisplay}. It activates House ${houseFromLagna} from your Natal Lagna and House ${houseFromMoon} from your Natal Moon, operating with a ${overallTransitVerdictLabel.toLowerCase()}.`;

  return {
    planet: pName,
    transitSign: transitPos.sign,
    transitDegreeStr,
    transitDignity: dignity,
    transitDignityDisplay: dignityDisplay,
    isRetrograde: transitPos.isRetrograde,
    speedTier,
    speedTierLabel,
    houseFromLagna,
    houseFromLagnaTitle,
    houseFromMoon,
    isBeneficFromMoon,
    sadeSatiStatus,
    dhaiyaStatus,
    overallTransitVerdict,
    overallTransitVerdictLabel,
    supportiveEffects,
    cautionaryEffects,
    natalHits,
    summary,
  };
}
