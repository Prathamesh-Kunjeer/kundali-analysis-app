// ============================================================
//  PLANET DEEP DIVE ENGINE — Benefic vs. Malefic Synthesis
//  Evaluates each of the 9 planets across 4 classical Vedic dimensions:
//  1. Functional Role for the natal Lagna
//  2. Dignity & Condition (including Neecha Bhanga)
//  3. House Placement & Outgoing Aspects
//  4. Incoming Influences (Conjunctions & Parashari Drishti)
// ============================================================

import type {
  Planet, Sign, Dignity, StrengthLevel, FunctionalNature,
  KundaliChart
} from './models';
import { PLANET_LABELS } from './constants';
import { evaluateNeechaBhanga } from './domainSynthesis';

export type PlanetName =
  | 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter'
  | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';

export const ALL_NINE_PLANETS: PlanetName[] = [
  'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter',
  'Venus', 'Saturn', 'Rahu', 'Ketu'
];

export interface IncomingInfluence {
  planet: Planet;
  type: 'conjunction' | 'aspect';
  drishtiName?: string; // e.g. "7th Drishti", "10th Drishti", "5th Drishti"
  isSupportive: boolean;
  effectTitle: string;
  description: string;
}

export interface EffectItem {
  area: string;
  effect: string;
  astrologicalReason: string;
}

export interface PlanetBalanceAnalysis {
  planet: PlanetName;
  sign: Sign;
  house: number;
  degreeStr: string;
  dignity: Dignity;
  dignityDisplay: string;
  isRetrograde: boolean;
  isCombust: boolean;
  hasNeechaBhanga: boolean;
  neechaBhangaReason: string;
  functionalRole: FunctionalNature;
  functionalRoleDisplay: string;
  strengthScore: number;
  strengthLevel: StrengthLevel;
  overallBalance: 'Benefic' | 'Mixed' | 'Challenged';
  overallBalanceLabel: string;
  housesOwned: number[];
  outgoingAspects: { house: number; drishti: string; houseSignificance: string }[];
  incomingInfluences: IncomingInfluence[];
  beneficEffects: EffectItem[];
  maleficEffects: EffectItem[];
  summary: string;
}

// ─── Human-Readable Dignity Mappings ──────────────────────────────────────────

const DIGNITY_DISPLAY_EN: Record<Dignity, string> = {
  Exalted: 'Exalted (Uchha)',
  Moolatrikona: 'Moolatrikona',
  OwnSign: 'Own Sign (Swakshetra)',
  GreatFriend: 'Great Friend Sign (Adhi Mitra)',
  Friend: 'Friendly Sign (Mitra)',
  Neutral: 'Neutral Sign (Sama)',
  Enemy: 'Enemy Sign (Shatru)',
  GreatEnemy: 'Bitter Enemy Sign (Adhi Shatru)',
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

const ROLE_DISPLAY_EN: Record<FunctionalNature, string> = {
  Yogakaraka: 'Yogakaraka (Supreme Benefic)',
  Benefic: 'Functional Benefic',
  Neutral: 'Functional Neutral',
  Malefic: 'Functional Malefic',
};

const ROLE_DISPLAY_MR: Record<FunctionalNature, string> = {
  Yogakaraka: 'योगकारक (अतिशुभ)',
  Benefic: 'शुभ फलदायी',
  Neutral: 'सम / तटस्थ',
  Malefic: 'अशुभ / आव्हानात्मक',
};

const PLANET_NAMES_MR: Record<Planet, string> = {
  Sun: 'सूर्य', Moon: 'चंद्र', Mars: 'मंगळ', Mercury: 'बुध',
  Jupiter: 'गुरू', Venus: 'शुक्र', Saturn: 'शनी', Rahu: 'राहू',
  Ketu: 'केतू', Ascendant: 'लग्न',
};

// ─── House Meanings ──────────────────────────────────────────────────────────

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

// ─── Classical Functional Nature Mapping per Lagna ────────────────────────────

const FUNCTIONAL_ROLES: Record<Sign, Record<PlanetName, FunctionalNature>> = {
  Aries: {
    Sun: 'Benefic', Moon: 'Benefic', Mars: 'Benefic', Mercury: 'Malefic',
    Jupiter: 'Benefic', Venus: 'Malefic', Saturn: 'Malefic', Rahu: 'Neutral', Ketu: 'Neutral'
  },
  Taurus: {
    Sun: 'Neutral', Moon: 'Malefic', Mars: 'Malefic', Mercury: 'Benefic',
    Jupiter: 'Malefic', Venus: 'Benefic', Saturn: 'Yogakaraka', Rahu: 'Benefic', Ketu: 'Neutral'
  },
  Gemini: {
    Sun: 'Malefic', Moon: 'Neutral', Mars: 'Malefic', Mercury: 'Benefic',
    Jupiter: 'Neutral', Venus: 'Benefic', Saturn: 'Benefic', Rahu: 'Benefic', Ketu: 'Neutral'
  },
  Cancer: {
    Sun: 'Benefic', Moon: 'Benefic', Mars: 'Yogakaraka', Mercury: 'Malefic',
    Jupiter: 'Benefic', Venus: 'Malefic', Saturn: 'Malefic', Rahu: 'Neutral', Ketu: 'Neutral'
  },
  Leo: {
    Sun: 'Benefic', Moon: 'Neutral', Mars: 'Yogakaraka', Mercury: 'Benefic',
    Jupiter: 'Benefic', Venus: 'Malefic', Saturn: 'Malefic', Rahu: 'Neutral', Ketu: 'Neutral'
  },
  Virgo: {
    Sun: 'Neutral', Moon: 'Malefic', Mars: 'Malefic', Mercury: 'Benefic',
    Jupiter: 'Neutral', Venus: 'Benefic', Saturn: 'Benefic', Rahu: 'Benefic', Ketu: 'Neutral'
  },
  Libra: {
    Sun: 'Malefic', Moon: 'Neutral', Mars: 'Malefic', Mercury: 'Benefic',
    Jupiter: 'Malefic', Venus: 'Benefic', Saturn: 'Yogakaraka', Rahu: 'Benefic', Ketu: 'Neutral'
  },
  Scorpio: {
    Sun: 'Benefic', Moon: 'Benefic', Mars: 'Benefic', Mercury: 'Malefic',
    Jupiter: 'Benefic', Venus: 'Malefic', Saturn: 'Malefic', Rahu: 'Neutral', Ketu: 'Neutral'
  },
  Sagittarius: {
    Sun: 'Benefic', Moon: 'Neutral', Mars: 'Benefic', Mercury: 'Neutral',
    Jupiter: 'Benefic', Venus: 'Malefic', Saturn: 'Neutral', Rahu: 'Neutral', Ketu: 'Benefic'
  },
  Capricorn: {
    Sun: 'Neutral', Moon: 'Malefic', Mars: 'Neutral', Mercury: 'Benefic',
    Jupiter: 'Malefic', Venus: 'Yogakaraka', Saturn: 'Benefic', Rahu: 'Benefic', Ketu: 'Neutral'
  },
  Aquarius: {
    Sun: 'Neutral', Moon: 'Malefic', Mars: 'Neutral', Mercury: 'Benefic',
    Jupiter: 'Neutral', Venus: 'Yogakaraka', Saturn: 'Benefic', Rahu: 'Benefic', Ketu: 'Neutral'
  },
  Pisces: {
    Sun: 'Neutral', Moon: 'Benefic', Mars: 'Benefic', Mercury: 'Neutral',
    Jupiter: 'Benefic', Venus: 'Malefic', Saturn: 'Malefic', Rahu: 'Neutral', Ketu: 'Benefic'
  },
};

// ─── Core Logic ───────────────────────────────────────────────────────────────

/**
 * Evaluates a single planet's benefic vs malefic balance dynamically from KundaliChart.
 */
export function analyzePlanetBalance(
  planet: PlanetName | Planet,
  chart: KundaliChart,
  language: 'en' | 'mr' = 'en'
): PlanetBalanceAnalysis {
  const pName = planet as PlanetName;
  const pos = chart.planets[pName];
  if (!pos) {
    throw new Error(`Planet ${planet} not found in chart data.`);
  }

  const isMr = language === 'mr';
  const lagnaSign = chart.lagnaSign;
  const analysis = chart.planetAnalysis[pName];

  // 1. Functional Role
  const functionalRole = FUNCTIONAL_ROLES[lagnaSign]?.[pName] ?? analysis?.functionalNature ?? 'Neutral';
  const functionalRoleDisplay = isMr ? ROLE_DISPLAY_MR[functionalRole] : ROLE_DISPLAY_EN[functionalRole];

  // 2. Dignity & Conditions
  const dignity = pos.dignity;
  const dignityDisplay = isMr ? DIGNITY_DISPLAY_MR[dignity] : DIGNITY_DISPLAY_EN[dignity];
  const isRetrograde = pos.isRetrograde;
  const isCombust = pos.isCombust;
  const nbResult = dignity === 'Debilitated' ? evaluateNeechaBhanga(pName, chart) : { hasBhanga: false, reasonEn: '', reasonMr: '' };
  const hasNeechaBhanga = nbResult.hasBhanga;
  const neechaBhangaReason = isMr ? nbResult.reasonMr : nbResult.reasonEn;

  // Degree formatted
  const degD = Math.floor(pos.degreeInSign);
  const degM = Math.floor((pos.degreeInSign - degD) * 60);
  const degreeStr = `${degD}° ${String(degM).padStart(2, '0')}' in ${pos.sign}`;

  // Houses owned
  const housesOwned = analysis?.houseOwnership ?? [];

  // Outgoing aspects
  const outgoingAspects: { house: number; drishti: string; houseSignificance: string }[] = [];
  const rawOutgoing = chart.aspects.filter(a => a.fromPlanet === pName);
  for (const a of rawOutgoing) {
    const domain = isMr ? HOUSE_DOMAINS_MR[a.toHouse]?.title : HOUSE_DOMAINS_EN[a.toHouse]?.title;
    outgoingAspects.push({
      house: a.toHouse,
      drishti: `${a.houseOffset}th Drishti`,
      houseSignificance: domain ?? `House ${a.toHouse}`,
    });
  }

  // 3. Incoming Influences (Conjunctions & Aspects)
  const incomingInfluences: IncomingInfluence[] = [];

  // A. Conjunctions (same house)
  for (const otherName of ALL_NINE_PLANETS) {
    if (otherName === pName) continue;
    const otherPos = chart.planets[otherName];
    if (otherPos && otherPos.house === pos.house) {
      const isSupportive = ['Jupiter', 'Venus'].includes(otherName) ||
        (otherName === 'Mercury' && !otherPos.isCombust) ||
        (otherName === 'Moon' && chart.panchang?.tithi?.paksha === 'Shukla');

      let effectTitle = '';
      let description = '';

      if (isMr) {
        if (otherName === 'Mercury' && pName === 'Sun') {
          effectTitle = 'बुधादित्य प्रभाव (युती)';
          description = 'बुध-सूर्य एकत्र असल्याने बौद्धिक प्रगती, तीव्र स्मरणशक्ती आणि प्रशासकीय कुशलता मिळते.';
        } else if (otherName === 'Jupiter') {
          effectTitle = `गुरू युती (${PLANET_NAMES_MR[otherName]})`;
          description = 'देवगुरूचे साहाय्य असल्याने या भावातील कार्यांमध्ये ईश्वरी पाठबळ व सन्मान प्राप्त होतो.';
        } else if (otherName === 'Saturn') {
          effectTitle = `शनी युती (${PLANET_NAMES_MR[otherName]})`;
          description = 'शनीची उपस्थिती कठीण शिस्त, जबाबदारीचे ओझे आणि कार्यात संयमाची कठोर परीक्षा घेते.';
        } else if (otherName === 'Mars') {
          effectTitle = `मंगळ युती (${PLANET_NAMES_MR[otherName]})`;
          description = 'मंगळामुळे ऊर्जा व उत्साह वाढतो, परंतु घाईगडबड आणि वादविवादाची शक्यता राहते.';
        } else if (otherName === 'Rahu') {
          effectTitle = `राहू युती (${PLANET_NAMES_MR[otherName]})`;
          description = 'राहूच्या प्रभावामुळे तीव्र महत्त्वाकांक्षा वाढते, पण संभ्रम व चढ-उतार संभवतात.';
        } else if (otherName === 'Ketu') {
          effectTitle = `केतू युती (${PLANET_NAMES_MR[otherName]})`;
          description = 'केतू भौतिक विषयांपासून विरक्ती, एकांत आणि अचानक खंड निर्माण करतो.';
        } else {
          effectTitle = `${PLANET_NAMES_MR[otherName]} सोबत युती`;
          description = `${pos.house} व्या भावात दोन्ही ग्रहांचे संयुक्त परिणाम दिसून येतात.`;
        }
      } else {
        if (otherName === 'Mercury' && pName === 'Sun') {
          effectTitle = 'Budhaditya Yoga Influence';
          description = 'Conjunction with Mercury sharpens analytical intellect, executive decision-making, and articulation.';
        } else if (otherName === 'Jupiter') {
          effectTitle = 'Guru Conjunction (Jupiter)';
          description = 'Protected by Jupiter’s expansive presence, infusing divine grace, ethical strength, and wisdom.';
        } else if (otherName === 'Saturn') {
          effectTitle = 'Saturn Conjunction';
          description = 'Demands deep perseverance, imposing duty, delays, and structural testing in this house.';
        } else if (otherName === 'Mars') {
          effectTitle = 'Mars Conjunction';
          description = 'Injects intense drive and passion, but raises friction, impatience, or fiery reactions.';
        } else if (otherName === 'Rahu') {
          effectTitle = 'Rahu Conjunction';
          description = 'Amplifies worldly appetite and unconventional thinking, but creates volatile illusions.';
        } else if (otherName === 'Ketu') {
          effectTitle = 'Ketu Conjunction';
          description = 'Promotes spiritual discernment and detachment, but can create abrupt voids in material matters.';
        } else {
          effectTitle = `Conjoined with ${PLANET_LABELS[otherName].english}`;
          description = `Shares House ${pos.house}, co-mingling energies in this specific sector.`;
        }
      }

      incomingInfluences.push({
        planet: otherName,
        type: 'conjunction',
        isSupportive,
        effectTitle,
        description,
      });
    }
  }

  // B. Incoming Aspects (Drishti from other planets)
  const incomingAspects = chart.aspects.filter(a => a.toHouse === pos.house && a.fromPlanet !== pName && a.fromPlanet !== 'Ascendant');
  for (const asp of incomingAspects) {
    const fromP = asp.fromPlanet as PlanetName;
    const isSupportive = ['Jupiter', 'Venus'].includes(fromP) ||
      (fromP === 'Mercury' && !chart.planets[fromP]?.isCombust) ||
      (fromP === 'Moon' && chart.panchang?.tithi?.paksha === 'Shukla');

    let effectTitle = '';
    let description = '';

    if (isMr) {
      if (fromP === 'Jupiter') {
        effectTitle = `गुरूची ${asp.houseOffset}वी अमृत दृष्टी`;
        description = 'गुरूची दृष्टी सर्व दोषांचे शमन करते आणि या ग्रहाला नैतिक बळ व अनुकूल संधी प्रदान करते.';
      } else if (fromP === 'Saturn') {
        effectTitle = `शनीची ${asp.houseOffset}वी वक्र दृष्टी`;
        description = 'शनीची दृष्टी विलंब, मानसिक ताण आणि कठोर परिश्रमानंतरच यशाची प्राप्ती दर्शवते.';
      } else if (fromP === 'Mars') {
        effectTitle = `मंगळाची ${asp.houseOffset}वी आक्रमक दृष्टी`;
        description = 'मंगळाची दृष्टी कार्यक्षमता वाढवते, परंतु तडकाफडकी निर्णय व तणावाचे प्रसंग निर्माण करू शकते.';
      } else if (fromP === 'Rahu') {
        effectTitle = `राहूची ${asp.houseOffset}वी दृष्टी`;
        description = 'राहूची दृष्टी गूढ विचार, अनपेक्षित फेरबदल आणि तात्पुरता संभ्रम निर्माण करू शकते.';
      } else if (fromP === 'Venus') {
        effectTitle = `शुक्राची ७वी सौम्य दृष्टी`;
        description = 'शुक्राची दृष्टी सौहार्द, कलात्मक दृष्टिकोन आणि सहकार्याची भावना जागृत करते.';
      } else {
        effectTitle = `${PLANET_NAMES_MR[fromP]} ची ${asp.houseOffset}वी दृष्टी`;
        description = `${asp.fromHouse} व्या भावातून येणारी दृष्टी या भावावर विशिष्ट प्रभाव पाडते.`;
      }
    } else {
      if (fromP === 'Jupiter') {
        effectTitle = `Jupiter’s ${asp.houseOffset}th Aspect (Guru Drishti)`;
        description = 'Bestows divine shielding, elevating judgment, mitigating friction, and opening breakthrough opportunities.';
      } else if (fromP === 'Saturn') {
        effectTitle = `Saturn’s ${asp.houseOffset}th Aspect`;
        description = 'Casts heavy karmic scrutiny, imposing delays, reality-checks, and demanding patience.';
      } else if (fromP === 'Mars') {
        effectTitle = `Mars’s ${asp.houseOffset}th Aspect`;
        description = 'Triggers urgency and intense competitive drive, but may prompt impulsive reactions.';
      } else if (fromP === 'Rahu') {
        effectTitle = `Rahu’s ${asp.houseOffset}th Aspect`;
        description = 'Introduces restlessness, unconventional impulses, and occasional misdirection.';
      } else if (fromP === 'Venus') {
        effectTitle = `Venus’s 7th Aspect`;
        description = 'Softens harsh tendencies, attracting diplomatic alliances and social grace.';
      } else {
        effectTitle = `Aspect from ${PLANET_LABELS[fromP].english} (${asp.houseOffset}th Drishti)`;
        description = `Casts influence from House ${asp.fromHouse}, affecting how this planet expresses its significations.`;
      }
    }

    incomingInfluences.push({
      planet: fromP,
      type: 'aspect',
      drishtiName: `${asp.houseOffset}th Drishti`,
      isSupportive,
      effectTitle,
      description,
    });
  }

  // 4. Synthesize Benefic vs. Malefic Lists
  const beneficEffects: EffectItem[] = [];
  const maleficEffects: EffectItem[] = [];

  const supportiveInfluences = incomingInfluences.filter(i => i.isSupportive);
  const afflictingInfluences = incomingInfluences.filter(i => !i.isSupportive);

  // A. Placed House Effects
  const placedDomain = isMr ? HOUSE_DOMAINS_MR[pos.house] : HOUSE_DOMAINS_EN[pos.house];
  const isHighDignity = ['Exalted', 'Moolatrikona', 'OwnSign', 'GreatFriend', 'Friend'].includes(dignity);
  const isLowDignity = ['Debilitated', 'Enemy', 'GreatEnemy'].includes(dignity);

  if (isHighDignity || functionalRole === 'Yogakaraka' || functionalRole === 'Benefic' || hasNeechaBhanga) {
    let reason = '';
    if (hasNeechaBhanga) {
      reason = isMr
        ? `नीच राशीत असूनही नीचभंग राजयोगामुळे (${neechaBhangaReason}) प्रारंभीच्या संघर्षानंतर मोठे यश मिळते`
        : `Achieves Neecha Bhanga (${neechaBhangaReason}), turning early vulnerability into profound mastery`;
    } else if (dignity === 'OwnSign' || dignity === 'Moolatrikona') {
      reason = isMr
        ? `स्वराशीत (${pos.sign}) ${pos.house} व्या भावात स्थित असल्याने नैसर्गिक अनुकूलता लाभते`
        : `Placed comfortably in own sign (${pos.sign}) in House ${pos.house}`;
    } else if (dignity === 'Exalted') {
      reason = isMr
        ? `उच्च राशीत (${pos.sign}) सर्वोच्च बळावर विराजमान`
        : `Exalted at peak strength in ${pos.sign}`;
    } else {
      reason = isMr
        ? `${pos.house} व्या भावात मित्र राशीत अनुकूल स्थिती`
        : `Comfortably placed in a supportive sign in House ${pos.house}`;
    }

    if (supportiveInfluences.length > 0) {
      const supNames = supportiveInfluences.map(s => isMr ? PLANET_NAMES_MR[s.planet] : PLANET_LABELS[s.planet].english).join(', ');
      reason += isMr ? ` व ${supNames} चे शुभ पाठबळ` : ` and backed by ${supNames}`;
    }

    beneficEffects.push({
      area: placedDomain?.title ?? (isMr ? `${pos.house} वा भाव` : `House ${pos.house}`),
      effect: isMr
        ? `${pos.house} व्या भावाशी संबंधित ${placedDomain?.desc ?? 'क्षेत्रात'} उल्लेखनीय प्रगती व सुरक्षितता प्राप्त होते.`
        : `Directly empowers ${placedDomain?.desc ?? 'this life area'}, providing vitality, focus, and sustained progress.`,
      astrologicalReason: reason,
    });
  }

  if (isLowDignity && !hasNeechaBhanga) {
    let reason = isMr
      ? `${pos.house} व्या भावात ${dignityDisplay} स्थितीत असल्याने पूर्ण शक्ती व्यक्त करण्यात अडथळे येतात`
      : `Placed in ${dignityDisplay} in House ${pos.house}, struggling to express core significations smoothly`;

    if (isCombust) reason += isMr ? ' व सूर्य सान्निध्याने अस्त' : ' and combust by the Sun';
    if (afflictingInfluences.length > 0) {
      const affNames = afflictingInfluences.map(s => isMr ? PLANET_NAMES_MR[s.planet] : PLANET_LABELS[s.planet].english).join(', ');
      reason += isMr ? ` तसेच ${affNames} चा प्रतिकूल दबाव` : ` under pressure from ${affNames}`;
    }

    maleficEffects.push({
      area: placedDomain?.title ?? (isMr ? `${pos.house} वा भाव` : `House ${pos.house}`),
      effect: isMr
        ? `${pos.house} व्या भावाशी संबंधित विषयात विलंब, अनपेक्षित खर्च किंवा मानसिक ताण जाणवू शकतो.`
        : `Friction, unexpected delays, or vulnerability in matters of ${placedDomain?.desc ?? 'this house'}.`,
      astrologicalReason: reason,
    });
  }

  // B. Owned Houses Effects
  for (const hNum of housesOwned) {
    const domain = isMr ? HOUSE_DOMAINS_MR[hNum] : HOUSE_DOMAINS_EN[hNum];
    const isDusthanaLord = [6, 8, 12].includes(hNum);

    if (functionalRole === 'Yogakaraka') {
      beneficEffects.push({
        area: domain?.title ?? (isMr ? `${hNum} वा भाव` : `House ${hNum}`),
        effect: isMr
          ? `योगकारक ग्रह म्हणून ${hNum} व्या भावाचे अधिपत्य अत्यंत लाभदायक ठरते; प्रतिष्ठा व यश वृद्धिंगत होते.`
          : `As Yogakaraka lord of House ${hNum}, this Graha turns this sector into a cornerstone of achievement and stability.`,
        astrologicalReason: isMr
          ? `${lagnaSign} लग्नासाठी केंद्र व त्रिकोणाचे शुभ अधिपत्य`
          : `Rules key Kendra/Trikona (House ${hNum}) for ${lagnaSign} Lagna`,
      });
    } else if (functionalRole === 'Benefic' && !isDusthanaLord) {
      beneficEffects.push({
        area: domain?.title ?? (isMr ? `${hNum} वा भाव` : `House ${hNum}`),
        effect: isMr
          ? `${hNum} व्या भावाच्या क्षेत्रात सातत्यपूर्ण वाढ व अनुकूल परिणाम मिळतात.`
          : `Promotes natural growth and constructive opportunities in ${domain?.desc ?? 'this sphere'}.`,
        astrologicalReason: isMr
          ? `${hNum} व्या भावाचा शुभ स्वामी`
          : `Functional benefic ruling House ${hNum} for ${lagnaSign} Lagna`,
      });
    } else if (isDusthanaLord) {
      if ([6, 8, 12].includes(pos.house)) {
        // Vipareeta Raja Yoga
        beneficEffects.push({
          area: isMr ? 'विपरीत राजयोग (संकटातून विजय)' : 'Triumph Through Adversity (Vipareeta Raja Yoga)',
          effect: isMr
            ? `${hNum} व्या भावाचा स्वामी ${pos.house} व्या भावात असल्याने विरोधकांवर मात आणि कठीण प्रसंगातून अचानक भाग्योदय होतो.`
            : `Dusthana lord (House ${hNum}) placed in House ${pos.house}, generating strength through crisis and defeating competitive hurdles.`,
          astrologicalReason: isMr
            ? `त्रिक भावाचा स्वामी त्रिक भावात स्थित (विपरीत राजयोग)`
            : `Lord of ${hNum}th placed in ${pos.house}th house`,
        });
      } else {
        maleficEffects.push({
          area: domain?.title ?? (isMr ? `${hNum} वा भाव` : `House ${hNum}`),
          effect: isMr
            ? `${hNum} व्या भावाचे अधिपत्य असल्याने कामात अडथळे, जबाबदाऱ्यांचे ओझे किंवा अनावश्यक तणाव येऊ शकतो.`
            : `Carries the challenging portfolio of House ${hNum}, occasionally triggering disputes, strain, or friction.`,
          astrologicalReason: isMr
            ? `${lagnaSign} लग्नासाठी ${hNum} व्या त्रिक भावाचा स्वामी`
            : `Rules Dusthana House ${hNum} for ${lagnaSign} Lagna`,
        });
      }
    }
  }

  // C. Aspects & Conjunction Impacts
  for (const inf of incomingInfluences) {
    const infName = isMr ? PLANET_NAMES_MR[inf.planet] : PLANET_LABELS[inf.planet].english;
    if (inf.isSupportive) {
      beneficEffects.push({
        area: isMr ? `${infName} कडून ईश्वरी कृपा` : `Grace & Support from ${infName}`,
        effect: inf.description,
        astrologicalReason: isMr
          ? `${inf.effectTitle} (${pos.house} व्या भावात प्रभाव)`
          : `${inf.effectTitle} influencing House ${pos.house}`,
      });
    } else {
      maleficEffects.push({
        area: isMr ? `${infName} चा दबाव व आव्हाने` : `Pressure & Scrutiny from ${infName}`,
        effect: inf.description,
        astrologicalReason: isMr
          ? `${inf.effectTitle} (${pos.house} व्या भावात प्रभाव)`
          : `${inf.effectTitle} casting influence on House ${pos.house}`,
      });
    }
  }

  // D. Outgoing Aspect Gifts
  if (isHighDignity && ['Jupiter', 'Venus', 'Mercury', 'Moon'].includes(pName)) {
    for (const out of outgoingAspects) {
      beneficEffects.push({
        area: out.houseSignificance,
        effect: isMr
          ? `${PLANET_NAMES_MR[pName]} ची शुभ दृष्टी या भावातील दोषांचे निवारण करते आणि अनुकूल फळ देते.`
          : `Benefic aspect protects and elevates matters of ${out.houseSignificance}.`,
        astrologicalReason: isMr
          ? `${pos.house} व्या भावातून पडणारी ${out.drishti}`
          : `Casts ${out.drishti} from House ${pos.house}`,
      });
    }
  } else if (['Saturn', 'Mars', 'Rahu'].includes(pName)) {
    for (const out of outgoingAspects.slice(0, 1)) {
      maleficEffects.push({
        area: out.houseSignificance,
        effect: isMr
          ? `या भावावर दृष्टी असल्याने कार्यात विलंब, संयम आणि सातत्यपूर्ण परिश्रमांची आवश्यकता राहील.`
          : `Aspect demands discipline, introducing delays or competitive stress in ${out.houseSignificance}.`,
        astrologicalReason: isMr
          ? `${pos.house} व्या भावातून पडणारी ${out.drishti}`
          : `Casts ${out.drishti} from House ${pos.house}`,
      });
    }
  }

  // E. Guarantee Non-Empty Lists
  if (beneficEffects.length === 0) {
    beneficEffects.push({
      area: isMr ? 'सहनशीलता व कर्माधारित अनुभव' : 'Karmic Resilience & Inner Mastery',
      effect: isMr
        ? 'आव्हाने असली तरी हा ग्रह कठीण प्रसंगांना तोंड देण्याची आंतरिक ताकद व संयम प्रदान करतो.'
        : `Despite chart challenges, ${PLANET_LABELS[pName].english} builds deep endurance and invaluable real-world experience.`,
      astrologicalReason: isMr
        ? `${pos.house} व्या भावात स्थित राहून कर्माचे धडे देणे`
        : `Placed in House ${pos.house}, teaching discipline through experience`,
    });
  }

  if (maleficEffects.length === 0) {
    maleficEffects.push({
      area: isMr ? 'दक्षता व अतिरिक्त विस्तार टाळणे' : 'Maintaining Discipline & Moderation',
      effect: isMr
        ? 'हा ग्रह अतिशय अनुकूल असला तरी अतिआत्मविश्वास किंवा अनावश्यक विस्तार टाळणे हितावह ठरेल.'
        : `Highly dignified with no major afflictions. The primary caution is avoiding complacency or taking blessings for granted.`,
      astrologicalReason: isMr
        ? 'कोणतीही अनिष्ट दृष्टी किंवा पापग्रहांची युती नसणे'
        : 'Free from major malefic aspects or conjunctions',
    });
  }

  // 5. Overall Balance Classification
  const strengthScore = analysis?.strengthScore ?? 50;
  const strengthLvl = analysis?.strengthLevel ?? 'Moderate';

  let overallBalance: 'Benefic' | 'Mixed' | 'Challenged' = 'Mixed';
  if ((functionalRole === 'Yogakaraka' || functionalRole === 'Benefic') && isHighDignity && afflictingInfluences.length <= 1) {
    overallBalance = 'Benefic';
  } else if ((isLowDignity && !hasNeechaBhanga) || (afflictingInfluences.length >= 2 && !isHighDignity) || isCombust) {
    overallBalance = 'Challenged';
  } else {
    overallBalance = 'Mixed';
  }

  const overallBalanceLabel = isMr
    ? (overallBalance === 'Benefic' ? 'शुभ व फलदायी' : overallBalance === 'Challenged' ? 'आव्हानात्मक' : 'मिश्र फलदायी')
    : (overallBalance === 'Benefic' ? 'Predominantly Supportive' : overallBalance === 'Challenged' ? 'Challenged & Demanding' : 'Mixed Balance');

  // Summary sentence
  const pDisplay = isMr ? PLANET_NAMES_MR[pName] : PLANET_LABELS[pName].english;
  const summary = isMr
    ? `${pDisplay} ग्रह सध्या ${pos.house} व्या भावात (${pos.sign}), ${dignityDisplay} स्थितीत आहे. हा ग्रह ${overallBalanceLabel} स्वरूपात कार्य करत असून एकूण बळ ${strengthScore}/100 (${strengthLvl}) आहे.`
    : `${pDisplay} is positioned in House ${pos.house} (${pos.sign}) in ${dignityDisplay}. Functioning with a ${overallBalanceLabel.toLowerCase()} nature, carrying a composite strength of ${strengthScore}/100 (${strengthLvl}).`;

  return {
    planet: pName,
    sign: pos.sign,
    house: pos.house,
    degreeStr,
    dignity,
    dignityDisplay,
    isRetrograde,
    isCombust,
    hasNeechaBhanga,
    neechaBhangaReason,
    functionalRole,
    functionalRoleDisplay,
    strengthScore,
    strengthLevel: strengthLvl,
    overallBalance,
    overallBalanceLabel,
    housesOwned,
    outgoingAspects,
    incomingInfluences,
    beneficEffects,
    maleficEffects,
    summary,
  };
}
