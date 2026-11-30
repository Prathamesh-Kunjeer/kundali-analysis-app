// ============================================================
//  DOMAIN SYNTHESIS ENGINE — Classical Vedic Interpretation Synthesis
//  Layer 2: Pure Astrological Rules & Text Synthesis (Zero UI dependencies)
//  Synthesizes Bhavas, Lords, Dignities, Aspects, Yogas, and Dashas
// ============================================================

import type { KundaliChart, Planet, Sign, Dignity, BodyPlanet } from './models';
import { PLANET_LABELS } from './constants';

export interface LifeTheme {
  icon: string;
  title: string;
  headline: string;
  body: string;
  level: 'positive' | 'caution' | 'neutral';
  targetTab?: string;
}

// ─── Localized Astrological Dictionaries (Marathi / English) ──────────────────

const PLANET_NAMES_MR: Record<Planet, string> = {
  Sun: 'सूर्य',
  Moon: 'चंद्र',
  Mars: 'मंगळ',
  Mercury: 'बुध',
  Jupiter: 'गुरु',
  Venus: 'शुक्र',
  Saturn: 'शनि',
  Rahu: 'राहु',
  Ketu: 'केतू',
  Ascendant: 'लग्न',
};

const SIGN_NAMES_MR: Record<Sign, string> = {
  Aries: 'मेष',
  Taurus: 'वृषभ',
  Gemini: 'मिथुन',
  Cancer: 'कर्क',
  Leo: 'सिंह',
  Virgo: 'कन्या',
  Libra: 'तूळ',
  Scorpio: 'वृश्चिक',
  Sagittarius: 'धनु',
  Capricorn: 'मकर',
  Aquarius: 'कुंभ',
  Pisces: 'मीन',
};

export function pName(p: Planet, lang: 'en' | 'mr'): string {
  return lang === 'mr' ? (PLANET_NAMES_MR[p] || p) : (PLANET_LABELS[p]?.english || p);
}

export function sName(s: Sign, lang: 'en' | 'mr'): string {
  return lang === 'mr' ? (SIGN_NAMES_MR[s] || s) : s;
}

export function formatDignityLabel(d: Dignity, lang: 'en' | 'mr'): string {
  if (lang === 'mr') {
    const mrMap: Record<Dignity, string> = {
      Exalted: 'उच्च',
      Moolatrikona: 'मूलत्रिकोण',
      OwnSign: 'स्वराशी',
      GreatFriend: 'अधिमित्र',
      Friend: 'मित्र',
      Neutral: 'सम',
      Enemy: 'शत्रू',
      GreatEnemy: 'अधिशत्रू',
      Debilitated: 'नीच',
    };
    return mrMap[d] || d;
  }
  const enMap: Record<Dignity, string> = {
    Exalted: 'Exalted',
    Moolatrikona: 'Moolatrikona',
    OwnSign: 'Own Sign',
    GreatFriend: 'Great Friend',
    Friend: 'Friendly',
    Neutral: 'Neutral',
    Enemy: 'Enemy Sign',
    GreatEnemy: 'Great Enemy Sign',
    Debilitated: 'Debilitated',
  };
  return enMap[d] || d;
}

// ─── Neecha Bhanga Evaluator ──────────────────────────────────────────────────

export interface NeechaBhangaResult {
  hasBhanga: boolean;
  reasonEn: string;
  reasonMr: string;
}

/**
 * Evaluates whether a debilitated planet achieves Neecha Bhanga (cancellation of debilitation)
 * according to classical criteria from Phaladeepika Ch. 6 and BPHS:
 * 1. Dispositor of the debilitated sign is in Kendra (1, 4, 7, 10) from Lagna or Moon.
 * 2. Exaltation lord of the debilitated sign is in Kendra (1, 4, 7, 10) from Lagna or Moon.
 */
export function evaluateNeechaBhanga(planet: Planet, chart: KundaliChart): NeechaBhangaResult {
  if (planet === 'Ascendant') return { hasBhanga: false, reasonEn: '', reasonMr: '' };
  const pos = chart.planets[planet];
  if (!pos || pos.dignity !== 'Debilitated') {
    return { hasBhanga: false, reasonEn: '', reasonMr: '' };
  }

  const kendraHouses = new Set([1, 4, 7, 10]);
  const moonHouse = chart.planets.Moon.house;

  // Dispositor of the sign
  const dispositor = chart.houses[pos.house - 1]?.lord;
  if (dispositor && dispositor !== 'Ascendant') {
    const dispPos = chart.planets[dispositor];
    if (dispPos) {
      if (kendraHouses.has(dispPos.house)) {
        return {
          hasBhanga: true,
          reasonEn: `dispositor ${PLANET_LABELS[dispositor].english} is placed in a natal Kendra (House ${dispPos.house})`,
          reasonMr: `राशीचा स्वामी ${PLANET_NAMES_MR[dispositor] || dispositor} केंद्र भावात (${dispPos.house} व्या भावात) आहे`,
        };
      }
      const distFromMoon = ((dispPos.house - moonHouse + 12) % 12) + 1;
      if (kendraHouses.has(distFromMoon)) {
        return {
          hasBhanga: true,
          reasonEn: `dispositor ${PLANET_LABELS[dispositor].english} is in a lunar Kendra (${distFromMoon}th from Moon)`,
          reasonMr: `राशीचा स्वामी ${PLANET_NAMES_MR[dispositor] || dispositor} चंद्रापासून केंद्र स्थानात (${distFromMoon} व्या स्थानात) आहे`,
        };
      }
    }
  }

  // Planet exalted in this sign
  const EXALTATION_LORDS: Record<Sign, Planet> = {
    Aries: 'Sun',
    Taurus: 'Moon',
    Gemini: 'Rahu',
    Cancer: 'Jupiter',
    Leo: 'Sun',
    Virgo: 'Mercury',
    Libra: 'Saturn',
    Scorpio: 'Ketu',
    Sagittarius: 'Jupiter',
    Capricorn: 'Mars',
    Aquarius: 'Saturn',
    Pisces: 'Venus',
  };
  const exaltLord = EXALTATION_LORDS[pos.sign];
  if (exaltLord && exaltLord !== 'Ascendant' && exaltLord !== planet) {
    const exPos = chart.planets[exaltLord];
    if (exPos) {
      if (kendraHouses.has(exPos.house)) {
        return {
          hasBhanga: true,
          reasonEn: `exaltation lord ${PLANET_LABELS[exaltLord].english} is situated in a natal Kendra (House ${exPos.house})`,
          reasonMr: `या राशीत उच्च होणारा ग्रह ${PLANET_NAMES_MR[exaltLord] || exaltLord} केंद्र भावात (${exPos.house} व्या भावात) आहे`,
        };
      }
      const distFromMoon = ((exPos.house - moonHouse + 12) % 12) + 1;
      if (kendraHouses.has(distFromMoon)) {
        return {
          hasBhanga: true,
          reasonEn: `exaltation lord ${PLANET_LABELS[exaltLord].english} is in a lunar Kendra (${distFromMoon}th from Moon)`,
          reasonMr: `या राशीत उच्च होणारा ग्रह ${PLANET_NAMES_MR[exaltLord] || exaltLord} चंद्रापासून केंद्र स्थानात (${distFromMoon} व्या स्थानात) आहे`,
        };
      }
    }
  }

  return { hasBhanga: false, reasonEn: '', reasonMr: '' };
}

// ─── Strict Dasha Connection Helper ───────────────────────────────────────────

/**
 * Strictly verifies whether a given planet activates a house or its lord:
 * Criteria: Rules the house, occupies the house, conjoins the house lord,
 * or aspects the house or house lord.
 */
export function planetActivatesHouse(
  planet: Planet | undefined,
  houseNum: number,
  chart: KundaliChart
): boolean {
  if (!planet || planet === 'Ascendant') return false;
  const house = chart.houses[houseNum - 1];
  if (!house) return false;
  const houseLord = house.lord;
  const planetPos = chart.planets[planet];
  const lordPos = chart.planets[houseLord];
  if (!planetPos || !lordPos) return false;

  // 1. Rules the house
  if (planet === houseLord) return true;

  // 2. Occupies the house
  if (planetPos.house === houseNum) return true;

  // 3. Conjoins the house lord
  if (planetPos.house === lordPos.house && planet !== houseLord) return true;

  // 4. Aspects the house or the house lord
  const aspectsHouse = chart.aspects.some(a => a.fromPlanet === planet && a.toHouse === houseNum);
  const aspectsLord = chart.aspects.some(a => a.fromPlanet === planet && a.toHouse === lordPos.house);
  if (aspectsHouse || aspectsLord) return true;

  return false;
}

/**
 * Builds a strict, tailored sentence describing the active Dasha connection.
 */
function synthesizeDashaPeriodNote(
  houseNums: number | number[],
  chart: KundaliChart,
  lang: 'en' | 'mr'
): string {
  const houses = Array.isArray(houseNums) ? houseNums : [houseNums];
  const curMaha = chart.dasha.currentMahadasha?.planet;
  const curAntar = chart.dasha.currentAntardasha?.planet;
  const mahaActive = houses.some(h => planetActivatesHouse(curMaha, h, chart));
  const antarActive = houses.some(h => planetActivatesHouse(curAntar, h, chart));

  if (mahaActive && antarActive && curMaha && curAntar) {
    return lang === 'mr'
      ? `सध्या सुरू असलेली ${pName(curMaha, 'mr')} महादशा आणि ${pName(curAntar, 'mr')} अंतर्दशा थेट या क्षेत्राला गती देत असल्याने हा काळ महत्त्वाच्या घडामोडींसाठी अत्यंत सक्रिय आहे.`
      : `Both your running ${pName(curMaha, 'en')} Mahadasha and ${pName(curAntar, 'en')} Antardasha strongly activate this domain, making this an accelerated phase for milestone results.`;
  }

  if (mahaActive && curMaha) {
    return lang === 'mr'
      ? `सध्या सुरू असलेली ${pName(curMaha, 'mr')} महादशा थेट या क्षेत्राशी संबंधित असल्याने हा दीर्घकालीन टप्पा प्रगतीसाठी अनुकूल आहे.`
      : `Your overarching ${pName(curMaha, 'en')} Mahadasha connects directly with this domain, providing a macro-level phase of focus and progression.`;
  }

  if (antarActive && curMaha && curAntar) {
    return lang === 'mr'
      ? `मुख्य ${pName(curMaha, 'mr')} महादशा इतर जीवनक्षेत्रांवर प्रभाव टाकत असली, तरी चालू ${pName(curAntar, 'mr')} अंतर्दशा थेट या क्षेत्राला गतिमान करत आहे.`
      : `While the overarching ${pName(curMaha, 'en')} Mahadasha governs broader chart themes, your current ${pName(curAntar, 'en')} Antardasha directly activates this specific domain for immediate developments.`;
  }

  if (curMaha) {
    return lang === 'mr'
      ? `चालू ${pName(curMaha, 'mr')} महादशा थेट या भावावर प्रभाव टाकत नसल्यामुळे या क्षेत्रातील प्रगती आकस्मिक बदलांपेक्षा नियमित परिश्रमांवर अवलंबून राहील.`
      : `Your running ${pName(curMaha, 'en')} Mahadasha operates outside this specific house axis, meaning progress here unfolds through steady routine rather than sudden cyclical shifts.`;
  }

  return '';
}

// ─── BPHS 10th Lord in 12 Bhavas (Career & Karma) ──────────────────────────────

const CAREER_LORD_IN_HOUSE: Record<number, { en: string; mr: string }> = {
  1: {
    en: 'promotes self-directed ambition, executive leadership, and autonomous enterprise. You rise through your personal drive and distinctive reputation.',
    mr: 'स्वतःच्या कर्तृत्वावर व स्वावलंबनाने कार्यक्षेत्रात प्रगती होते; स्वतंत्र नेतृत्व आणि स्वतः उभारलेल्या व्यवसायातून यश मिळते.',
  },
  2: {
    en: 'ties professional growth to financial consultancy, family assets, speech, commerce, or treasury administration. Professional output directly feeds your wealth.',
    mr: 'वाणी, वित्त, बँकिंग, सल्लागार किंवा कौटुंबिक व्यापारातून कार्योन्नती होते आणि व्यावसायिक यशामुळे थेट धनसंचय वाढतो.',
  },
  3: {
    en: 'channels career karma through enterprise, communications, media, technology, writing, and initiatives requiring courage and travel.',
    mr: 'संवाद, माध्यम, लेखन, तंत्रज्ञान, प्रवास आणि धाडसी उपक्रमांतून कार्यक्षेत्रात भरीव यश मिळते.',
  },
  4: {
    en: 'confers institutional authority and public recognition — achievements in education, real estate, governance, vehicles, or public welfare.',
    mr: 'शिक्षण, स्थावर मालमत्ता, वाहने, संस्थात्मक व्यवस्थापन किंवा लोकसेवेतून मान-सन्मान व अधिकारपद लाभते.',
  },
  5: {
    en: 'forms an auspicious Kendra-Trikona link — excellence in strategic advisory, investments, intellectual creations, state honors, or mentorship.',
    mr: 'केंद्र-त्रिकोण शुभ योग घडवतो; बुद्धिमत्ता, सल्लागार क्षेत्र, गुंतवणूक, कला आणि बौद्धिक कार्यातून प्रसिद्धी व राजमान्यता मिळते.',
  },
  6: {
    en: 'directs karma toward competitive services, healthcare/medicine, legal advocacy, administrative management, and overcoming rivalries.',
    mr: 'सेवा क्षेत्र, स्पर्धा परीक्षा, वैद्यकीय/आरोग्य, विधी आणि स्पर्धांवर मात करून कार्यक्षेत्रात वर्चस्व निर्माण होते.',
  },
  7: {
    en: 'emphasizes success in professional partnerships, commercial trade, public diplomacy, or business significantly supported by your life partner.',
    mr: 'व्यावसायिक भागीदारी, व्यापार, जनसंपर्क, परदेश व्यवहार आणि भागीदाराच्या सहकार्याने प्रगती होते.',
  },
  8: {
    en: 'connects professional life with research, confidential operations, deep analytics, transformative consulting, or specialized investigation.',
    mr: 'संशोधन, डेटा विश्लेषण, गुप्त अन्वेषण, विमा किंवा आकस्मिक परिवर्तनांतून कार्यक्षेत्रात नवीन वळण मिळते.',
  },
  9: {
    en: 'forms the sacred Dharma-Karma alignment — fortune elevates career through law, higher wisdom, publishing, international affairs, or ethical leadership.',
    mr: 'धर्म-कर्माचा सर्वोच्च राजयोग निर्माण करतो; उच्च शिक्षण, विधी, न्यायव्यवस्था, अध्यात्म आणि भाग्योदयातून सर्वोच्च प्रतिष्ठा मिळते.',
  },
  10: {
    en: 'resides in own home (Swa-kshetra) at the peak of authority — bestowing enduring professional reputation, institutional influence, and mastery in your vocation.',
    mr: 'स्वगृही दशम भावात असल्याने कार्यक्षेत्रात सर्वोच्च अधिकार, स्थिर कीर्ती, समाजात मान-सन्मान आणि उच्च पदाची प्राप्ती होते.',
  },
  11: {
    en: 'signifies compounding professional gains, powerful network circles, corporate prominence, and fulfillment of large-scale career ambitions.',
    mr: 'व्यावसायिक यशातून मोठा आर्थिक लाभ, विस्तीर्ण संपर्क जाळे आणि सर्व व्यावसायिक महत्त्वाकांक्षा पूर्ण होतात.',
  },
  12: {
    en: 'indicates career success in multinational corporations, foreign connections, healthcare institutions, or behind-the-scenes strategic roles.',
    mr: 'परदेश गमन, बहुराष्ट्रीय कंपन्या, आयात-निर्यात, रुग्णालये किंवा पडद्यामागील रणनीतिक कार्यातून यश मिळते.',
  },
};

// ─── BPHS 2nd Lord in 12 Bhavas (Accumulated Wealth) ──────────────────────────

const WEALTH_2ND_LORD_IN_HOUSE: Record<number, { en: string; mr: string }> = {
  1: {
    en: 'creates self-earned wealth and financial autonomy through personal enterprise.',
    mr: 'स्वतःच्या कर्तृत्वावर व बुद्धिमत्तेवर धनसंचय व आर्थिक स्वावलंबन निर्माण होते.',
  },
  2: {
    en: 'firmly stabilizes the treasury (Swa-kshetra), ensuring steady compounding and strong family financial backing.',
    mr: 'स्वगृही द्वितीय भावात असल्याने विपुल धनसंचय, स्थिर आर्थिक संपत्ती आणि कुटुंबाचा भक्कम आधार लाभतो.',
  },
  3: {
    en: 'channels wealth through courage, communications, commerce, and peer collaborations.',
    mr: 'स्वतःचे प्रयत्न, संवाद कौशल्य, माध्यम आणि बंधूंच्या सहकार्याने धनलाभ होतो.',
  },
  4: {
    en: 'yields tangible wealth through real estate, land, vehicles, home comforts, and maternal assets.',
    mr: 'जमीन, घरे, वाहने, शेती आणि स्थावर मालमत्तेतून संपत्तीमध्ये निरंतर वाढ होते.',
  },
  5: {
    en: 'establishes an auspicious Dhana Yoga — prosperity through investments, strategic insight, and creative intellect.',
    mr: 'शुभ धनयोग घडवतो; शेअर बाजार, हुशारी, सल्ला आणि योग्य गुंतवणुकीतून उत्तम संपत्ती लाभते.',
  },
  6: {
    en: 'builds wealth through competitive diligence and service; disciplined planning guards against unnecessary debt.',
    mr: 'चिकाटी, नोकरी आणि स्पर्धात्मक प्रयत्नांतून धन मिळते; कर्ज व खर्चावर नियंत्रण आवश्यक ठरते.',
  },
  7: {
    en: 'brings commercial wealth through partnerships, trade, and financial cooperation with the spouse.',
    mr: 'व्यापार, व्यावसायिक भागीदारी आणि विवाहाच्या माध्यमातून आर्थिक समृद्धी वाढते.',
  },
  8: {
    en: 'points to sudden asset shifts, inheritances, insurance windfalls, and non-linear income streams.',
    mr: 'आकस्मिक धनलाभ, वारसाहक्क किंवा गूढ मार्गाने संपत्ती मिळते; बचतीचे संरक्षण महत्त्वाचे आहे.',
  },
  9: {
    en: 'generates supreme fortune (Lakshmi Yoga) — effortless compounding through ethical and righteous means.',
    mr: 'भाग्य-लक्ष्मी योग निर्माण करतो; नशिबाची भक्कम साथ, नीतिमत्ता आणि सदाचारातून प्रचंड संपत्ती मिळते.',
  },
  10: {
    en: 'connects wealth directly to professional reputation, executive achievements, and prominent career status.',
    mr: 'उच्च पद, अधिकार, प्रतिष्ठा आणि कार्यक्षेत्रातील यशामुळे मोठा धनलाभ होतो.',
  },
  11: {
    en: 'activates the prime Maha-Dhana Yoga — compounding returns, multi-source income, and uninterrupted liquidity.',
    mr: 'सर्वोच्च महाधनयोग घडवतो; उत्पन्नाचे अनेक स्रोत, नियमित नफा आणि भरभराट लाभते.',
  },
  12: {
    en: 'indicates wealth linked to overseas avenues or philanthropy; systematic budgeting prevents leakages.',
    mr: 'परदेशी स्त्रोतातून धन किंवा धार्मिक सत्कार्यासाठी खर्च होतो; पद्धतशीर बचतीची गरज असते.',
  },
};

// ─── BPHS 11th Lord in 12 Bhavas (Gains & Cash Flow) ──────────────────────────

const GAINS_11TH_LORD_IN_HOUSE: Record<number, { en: string; mr: string }> = {
  1: {
    en: 'connects income with personal enterprise, fulfilling goals through self-drive.',
    mr: 'स्वतःच्या प्रयत्नांशी उत्पन्नाचा संबंध जोडतो आणि हिमतीवर उद्दिष्टे साध्य होतात.',
  },
  2: {
    en: 'ensures steady funneling of business gains into accumulated liquid savings.',
    mr: 'मिळणारा सर्व नफा थेट स्थिर बचतीमध्ये रूपांतरित होतो.',
  },
  3: {
    en: 'multiplies income through diverse commercial projects and peer alliances.',
    mr: 'विविध उपक्रम, प्रवास व जनसंपर्कातून आर्थिक लाभ होतो.',
  },
  4: {
    en: 'yields gains through real estate, agricultural yields, and parental comfort.',
    mr: 'स्थावर मालमत्ता व कौटुंबिक सौख्यातून निरंतर लाभ मिळतो.',
  },
  5: {
    en: 'brings wealth through smart speculation, investments, and creative wisdom.',
    mr: 'शेअर, हुशारी व बौद्धिक निर्णयातून प्रचंड नफा होतो.',
  },
  6: {
    en: 'generates earnings through overcoming competitive odds and methodical service.',
    mr: 'नोकरी व प्रतिस्पर्ध्यांवर मात करून उत्तम धनप्राप्ती होते.',
  },
  7: {
    en: 'brings lucrative partnerships, public patronage, and gains abroad.',
    mr: 'भागीदारी व व्यापारी करारातून मोठा नफा मिळतो.',
  },
  8: {
    en: 'suggests episodic or windfall gains; prudent risk management is essential.',
    mr: 'आकस्मिक नफा मिळतो; जोखमीच्या गुंतवणुकीत सावधगिरी बाळगावी.',
  },
  9: {
    en: 'creates high divine luck, connecting prosperity with mentors and righteous ethics.',
    mr: 'दैवी कृपा, उच्च शिक्षण व मार्गदर्शनातून भरभराट होते.',
  },
  10: {
    en: 'rewards professional efforts with apex remuneration and industry recognition.',
    mr: 'उच्च पदासह भरघोस आर्थिक मोबदला मिळतो.',
  },
  11: {
    en: 'maximizes income streams, social clout, and ambitious asset expansion.',
    mr: 'उत्पन्नाचे मार्ग सतत खुले राहतात आणि इच्छा पूर्ण होतात.',
  },
  12: {
    en: 'connects substantial gains with international avenues or spiritual philanthropy.',
    mr: 'परदेशातून उत्पन्न मिळते किंवा सत्कार्यासाठी खर्च होतो.',
  },
};

// ─── BPHS 7th Lord in 12 Bhavas (Relationships & Marriage) ────────────────────

const REL_7TH_LORD_IN_HOUSE: Record<number, { en: string; mr: string }> = {
  1: {
    en: 'binds your personal identity closely with partnerships; your spouse is influential and brings mutual devotion, though balancing independence is key.',
    mr: 'व्यक्तिमत्त्व आणि वैवाहिक जीवन एकमेकांशी घट्ट जोडलेले असते; जोडीदाराचा प्रभाव मोठा असतो आणि सहकार्याने प्रगती होते.',
  },
  2: {
    en: 'brings wealth and financial stability through marriage, fostering strong family ties and commercial partnership.',
    mr: 'विवाहानंतर कौटुंबिक संपत्तीत वाढ होते; जोडीदाराच्या सहकार्याने आर्थिक स्थैर्य लाभते.',
  },
  3: {
    en: 'emphasizes dynamic communication, joint travel, creative collaboration, and energetic partnership.',
    mr: 'नातेसंबंधात उत्तम संवाद, संयुक्त प्रवास, कल्पकता आणि परस्पर सहकार्याची गरज असते.',
  },
  4: {
    en: 'yields emotional happiness, domestic security, shared vehicular/property assets, and an affectionate partner.',
    mr: 'कौटुंबिक सौख्य, घराचे स्थैर्य, स्थावर मालमत्ता आणि प्रेमळ जोडीदाराचा लाभ होतो.',
  },
  5: {
    en: 'creates a romantic, dharmic bond — partnership marked by intellectual respect, creative joy, and auspicious family blessings.',
    mr: 'प्रेम, बौद्धिक आदर आणि आनंददायी वैवाहिक संबंध निर्माण होतात.',
  },
  6: {
    en: 'indicates a hardworking or service-oriented partner; conscious communication prevents health friction or misunderstandings.',
    mr: 'जोडीदार कष्टाळू किंवा सेवा क्षेत्रातील असतो; नातेसंबंधात मतभेद टाळण्यासाठी स्पष्ट संवाद आवश्यक ठरतो.',
  },
  7: {
    en: 'resides in own home (Swa-kshetra), blessing you with a dignified, attractive, and supportive life partner who brings harmony to your union.',
    mr: 'स्वगृही सप्तम भावात असल्याने देखणा, सुसंस्कृत आणि अत्यंत निष्ठावान जोडीदार मिळतो; वैवाहिक सौख्य उत्तम राहते.',
  },
  8: {
    en: 'creates a profound, karmic bond requiring transparency, mutual patience, and emotional depth to navigate transformational phases.',
    mr: 'नातेसंबंधात भावनिक सखोलता आणि कर्माधारित अनुबंध असतात; परस्पर विश्वास अत्यंत महत्त्वाचा ठरतो.',
  },
  9: {
    en: 'creates a sacred Bhagya-Kalatra connection — your partner brings good fortune, higher wisdom, and spiritual alignment.',
    mr: 'भाग्यवान जोडीदाराचा योग घडवतो; विवाहानंतर भाग्योदय होतो आणि अध्यात्मिक सुसंवाद लाभतो.',
  },
  10: {
    en: 'connects marriage with career elevation, public visibility, and a partner who actively champions your social status.',
    mr: 'जोडीदाराच्या पाठबळामुळे सामाजिक प्रतिष्ठा व कार्यक्षेत्रात मोठी प्रगती साध्य होते.',
  },
  11: {
    en: 'yields abundant social connections, fulfillment of relationship aspirations, and continuous gains through joint endeavors.',
    mr: 'विवाहामुळे विस्तीर्ण संपर्क जाळे, मित्रपरिवार आणि आर्थिक इच्छांची पूर्तता होते.',
  },
  12: {
    en: 'indicates deep intimacy, potential foreign connections, or spiritual partnership; cultivating emotional openness is vital.',
    mr: 'परदेश गमन किंवा एकांतात सुसंवाद साधणारा जोडीदार मिळतो; परस्परांमध्ये पारदर्शकता राखणे हिताचे ठरते.',
  },
};

// ─── 1. CAREER & STATUS SYNTHESIS ─────────────────────────────────────────────

export function synthesizeCareerStatus(chart: KundaliChart, lang: 'en' | 'mr' = 'en'): LifeTheme {
  const h10 = chart.houses[9]; // 10th house (0-indexed)
  const h10Sign = h10.sign;
  const h10Lord = h10.lord;
  const h10LordPos = chart.planets[h10Lord];
  const h10Planets = h10.planets.filter((p): p is BodyPlanet => p !== 'Ascendant');

  // Aspects on 10th house
  const aspectsOn10 = chart.aspects.filter(a => a.toHouse === 10);
  const aspectingPlanets = Array.from(new Set(aspectsOn10.map(a => a.fromPlanet)));

  // Career Yogas
  const careerYogaIds = new Set([
    'dharmakarma', 'amala', 'kendra_trikona_raja',
    'ruchaka', 'bhadra', 'hamsa', 'malavya', 'sasa', 'budhaditya'
  ]);
  const activeCareerYogas = chart.yogas.filter(y => careerYogaIds.has(y.id));

  // Dignity checks
  const isExalted = h10LordPos.dignity === 'Exalted';
  const isOwnSign = h10LordPos.dignity === 'OwnSign' || h10LordPos.dignity === 'Moolatrikona';
  const isFriendly = h10LordPos.dignity === 'Friend' || h10LordPos.dignity === 'GreatFriend';
  const isEnemy = h10LordPos.dignity === 'Enemy' || h10LordPos.dignity === 'GreatEnemy';
  const isDebilitated = h10LordPos.dignity === 'Debilitated';
  const nbResult = isDebilitated ? evaluateNeechaBhanga(h10Lord, chart) : { hasBhanga: false, reasonEn: '', reasonMr: '' };

  // Evaluate Tone Level
  let level: 'positive' | 'caution' | 'neutral' = 'neutral';
  if (isDebilitated && !nbResult.hasBhanga) {
    level = 'caution';
  } else if (isDebilitated && nbResult.hasBhanga) {
    level = 'neutral';
  } else if (isEnemy) {
    level = 'neutral';
  } else if (isExalted || isOwnSign || (isFriendly && activeCareerYogas.length > 0)) {
    level = 'positive';
  }

  // Build Headline
  let headline = '';
  if (lang === 'mr') {
    if (isDebilitated && !nbResult.hasBhanga) {
      headline = 'करिअरमध्ये यश मिळवण्यासाठी सातत्य व संयमाची आवश्यकता';
    } else if (isDebilitated && nbResult.hasBhanga) {
      headline = 'सुरुवातीच्या आव्हानांनंतर नीचभंग राजयोगामुळे कार्योन्नती';
    } else if (isEnemy) {
      headline = 'व्यावसायिक गुंतागुंत सोडवण्यासाठी धोरणात्मक नियोजनाची आवश्यकता';
    } else if (level === 'positive') {
      headline = `${pName(h10Lord, 'mr')} बळावर कार्यक्षेत्रात उच्च अधिकार व यश`;
    } else {
      headline = `${sName(h10Sign, 'mr')} राशी व ${pName(h10Lord, 'mr')} द्वारे संतुलित कार्यमार्ग`;
    }
  } else {
    if (isDebilitated && !nbResult.hasBhanga) {
      headline = 'Career Karma Demands Patience & Sustained Resilience';
    } else if (isDebilitated && nbResult.hasBhanga) {
      headline = 'Career Resilience Post-Hurdles via Neecha Bhanga';
    } else if (isEnemy) {
      headline = 'Navigating Professional Complexities via Strategic Focus';
    } else if (level === 'positive') {
      headline = `Dynamic Executive Karma Governed by ${pName(h10Lord, 'en')}`;
    } else {
      headline = `Balanced Professional Trajectory in ${sName(h10Sign, 'en')}`;
    }
  }

  // Synthesize Body Paragraphs
  const parts: string[] = [];
  const dignityLabel = formatDignityLabel(h10LordPos.dignity, lang);

  if (lang === 'mr') {
    const baseMeaning = CAREER_LORD_IN_HOUSE[h10LordPos.house]?.mr || '';
    parts.push(
      `दशम भाव (कर्म भाव) ${sName(h10Sign, 'mr')} राशीत असून त्याचा स्वामी ${pName(h10Lord, 'mr')} आहे. दशमेश ${pName(h10Lord, 'mr')} तुमच्या कुंडलीत ${h10LordPos.house} व्या भावात (${sName(h10LordPos.sign, 'mr')} - ${dignityLabel}) स्थित आहे.`
    );

    if (isDebilitated && !nbResult.hasBhanga) {
      parts.push(
        `दशमेश नीच राशीत असल्याने कार्यक्षेत्रात सुरुवातीला संघर्ष, अधिकारांशी मतभेद किंवा अस्थिरतेचा सामना करावा लागू शकतो; शॉर्टकट न घेता सातत्यपूर्ण परिश्रमानेच यश साध्य होईल.`
      );
    } else if (isDebilitated && nbResult.hasBhanga) {
      parts.push(
        `दशमेश नीच राशीत असला तरी नीचभंग राजयोग सक्रिय आहे (${nbResult.reasonMr}); यामुळे सुरुवातीच्या अडचणींनंतर अनुभवाच्या बळावर उच्च यश आणि अधिकारपद प्राप्त होते.`
      );
    } else if (isEnemy) {
      parts.push(
        `दशमेश शत्रू राशीत असल्याने कार्यक्षेत्रात चढाओढ व आव्हाने निर्माण होऊ शकतात; धोरणात्मक निर्णय आणि संयमाने मार्ग काढावा.`
      );
    } else {
      parts.push(`या ग्रहस्थितीमुळे ${baseMeaning}`);
    }

    if (h10Planets.length > 0) {
      parts.push(
        `दहाव्या भावात प्रत्यक्ष ${h10Planets.map(p => pName(p, 'mr')).join(', ')} ग्रह विराजमान असल्याने करिअरमध्ये विशिष्ट ताकद आणि कौशल्ये मिळतात.`
      );
    }
    if (aspectingPlanets.length > 0) {
      parts.push(
        `दशम भावावर ${aspectingPlanets.map(p => pName(p, 'mr')).join(', ')} ची दृष्टी असल्याने व्यावसायिक निर्णय व सामाजिक प्रतिष्ठेवर त्यांचा थेट प्रभाव पडतो.`
      );
    }

    if (activeCareerYogas.length > 0) {
      parts.push(
        `कुंडलीत ${activeCareerYogas.map(y => y.name).join(', ')} सारखे शुभ राजयोग सक्रिय आहेत, जे दीर्घकालीन अधिकारपद मिळवून देतात.`
      );
    }

    const dashaNote = synthesizeDashaPeriodNote(10, chart, 'mr');
    if (dashaNote) parts.push(dashaNote);
  } else {
    const baseMeaning = CAREER_LORD_IN_HOUSE[h10LordPos.house]?.en || '';
    parts.push(
      `Your 10th house of career falls in ${sName(h10Sign, 'en')}, governed by ${pName(h10Lord, 'en')}. The 10th lord is placed in House ${h10LordPos.house} in ${sName(h10LordPos.sign, 'en')} (${dignityLabel} dignity).`
    );

    if (isDebilitated && !nbResult.hasBhanga) {
      parts.push(
        `Because the 10th lord is in debilitation, professional status and authority do not manifest automatically; early career phases require patient resilience against bureaucratic friction or delayed recognition.`
      );
    } else if (isDebilitated && nbResult.hasBhanga) {
      parts.push(
        `Although the 10th lord is in debilitation, Neecha Bhanga conditions are active (${nbResult.reasonEn}), transmuting initial career hurdles into seasoned competence and enduring executive authority.`
      );
    } else if (isEnemy) {
      parts.push(
        `Because ${pName(h10Lord, 'en')} occupies an enemy sign, professional advancement requires navigating organizational politics and maintaining tactical focus.`
      );
    } else {
      parts.push(`This placement ${baseMeaning}`);
    }

    if (h10Planets.length > 0) {
      parts.push(
        `Occupying the 10th house, ${h10Planets.map(p => pName(p, 'en')).join(', ')} injects specialized industry capabilities and public visibility.`
      );
    }
    if (aspectingPlanets.length > 0) {
      parts.push(
        `The 10th house receives Parashari aspects from ${aspectingPlanets.map(p => pName(p, 'en')).join(', ')}, directly shaping executive decision-making.`
      );
    }

    if (activeCareerYogas.length > 0) {
      parts.push(
        `Key career combinations detected include ${activeCareerYogas.map(y => y.name).join(', ')}, reinforcing professional leadership.`
      );
    }

    const dashaNote = synthesizeDashaPeriodNote(10, chart, 'en');
    if (dashaNote) parts.push(dashaNote);
  }

  return {
    icon: 'career',
    title: lang === 'mr' ? 'करिअर व प्रतिष्ठा' : 'Career & Status',
    headline,
    body: parts.join(' '),
    level,
    targetTab: 'effects',
  };
}

// ─── 2. WEALTH & RESOURCES SYNTHESIS ──────────────────────────────────────────

export function synthesizeWealthResources(chart: KundaliChart, lang: 'en' | 'mr' = 'en'): LifeTheme {
  const h2 = chart.houses[1];   // 2nd house of accumulated wealth
  const h11 = chart.houses[10]; // 11th house of gains & cash flow

  const h2Sign = h2.sign;
  const h2Lord = h2.lord;
  const h2LordPos = chart.planets[h2Lord];

  const h11Sign = h11.sign;
  const h11Lord = h11.lord;
  const h11LordPos = chart.planets[h11Lord];

  const h2Planets = h2.planets.filter((p): p is BodyPlanet => p !== 'Ascendant');
  const h11Planets = h11.planets.filter((p): p is BodyPlanet => p !== 'Ascendant');

  // Aspects on 2nd and 11th
  const aspectsOn2 = chart.aspects.filter(a => a.toHouse === 2).map(a => a.fromPlanet);
  const aspectsOn11 = chart.aspects.filter(a => a.toHouse === 11).map(a => a.fromPlanet);
  const wealthAspects = Array.from(new Set([...aspectsOn2, ...aspectsOn11]));

  // Wealth Yogas
  const wealthYogaIds = new Set([
    'dhana_2_11', 'lakshmi', 'gajakesari', 'chandra_mangal',
    'ruchaka', 'malavya', 'sasa', 'hamsa', 'bhadra'
  ]);
  const activeWealthYogas = chart.yogas.filter(y => wealthYogaIds.has(y.id));

  // Dignity checks
  const h2Deb = h2LordPos.dignity === 'Debilitated';
  const h11Deb = h11LordPos.dignity === 'Debilitated';
  const h2Enemy = h2LordPos.dignity === 'Enemy' || h2LordPos.dignity === 'GreatEnemy';
  const h11Enemy = h11LordPos.dignity === 'Enemy' || h11LordPos.dignity === 'GreatEnemy';

  const h2NbResult = h2Deb ? evaluateNeechaBhanga(h2Lord, chart) : { hasBhanga: false, reasonEn: '', reasonMr: '' };
  const h11NbResult = h11Deb ? evaluateNeechaBhanga(h11Lord, chart) : { hasBhanga: false, reasonEn: '', reasonMr: '' };

  const hasUncancelledDebilitation = (h2Deb && !h2NbResult.hasBhanga) || (h11Deb && !h11NbResult.hasBhanga);
  const hasAnyDebilitation = h2Deb || h11Deb;
  const hasStrongDignity = ['Exalted', 'OwnSign', 'Moolatrikona'].includes(h2LordPos.dignity) ||
    ['Exalted', 'OwnSign', 'Moolatrikona'].includes(h11LordPos.dignity);

  // Evaluate Tone Level
  let level: 'positive' | 'caution' | 'neutral' = 'neutral';
  if (hasUncancelledDebilitation) {
    level = 'caution';
  } else if (hasAnyDebilitation || h2Enemy || h11Enemy) {
    level = 'neutral';
  } else if (activeWealthYogas.length > 0 && hasStrongDignity) {
    level = 'positive';
  } else if (activeWealthYogas.length > 0 || hasStrongDignity) {
    level = 'positive';
  }

  // Build Headline
  let headline = '';
  if (lang === 'mr') {
    if (hasUncancelledDebilitation) {
      headline = 'आर्थिक सुरक्षिततेसाठी सावधगिरी व शिस्तबद्ध नियोजनाची गरज';
    } else if (hasAnyDebilitation) {
      headline = 'सुरुवातीच्या आर्थिक चढ-उतारानंतर नीचभंग योगाने संपत्ती स्थैर्य';
    } else if (h2Enemy || h11Enemy) {
      headline = `${pName(h2Lord, 'mr')} व ${pName(h11Lord, 'mr')} द्वारे नियोजनबद्ध संपत्ती संचय`;
    } else if (level === 'positive') {
      headline = `धन भाव (${pName(h2Lord, 'mr')}) व लाभ भाव (${pName(h11Lord, 'mr')}) द्वारे मजबूत आर्थिक योग`;
    } else {
      headline = `${pName(h2Lord, 'mr')} आणि ${pName(h11Lord, 'mr')} द्वारे स्थिर व पद्धतशीर संपत्ती वाढ`;
    }
  } else {
    if (hasUncancelledDebilitation) {
      headline = 'Prudent Capital Protection & Structured Budgeting Advised';
    } else if (hasAnyDebilitation) {
      headline = 'Wealth Growth via Perseverance & Structured Planning';
    } else if (h2Enemy || h11Enemy) {
      headline = `Steady Resource Management via ${pName(h2Lord, 'en')} & ${pName(h11Lord, 'en')}`;
    } else if (level === 'positive') {
      headline = `Favorable Wealth Architecture via ${pName(h2Lord, 'en')} & ${pName(h11Lord, 'en')}`;
    } else {
      headline = `Steady Resource Accumulation via ${pName(h2Lord, 'en')} & ${pName(h11Lord, 'en')}`;
    }
  }

  // Synthesize Body Paragraphs
  const parts: string[] = [];
  const h2DignityLabel = formatDignityLabel(h2LordPos.dignity, lang);
  const h11DignityLabel = formatDignityLabel(h11LordPos.dignity, lang);

  if (lang === 'mr') {
    // 1. 2nd Lord Analysis
    const h2Meaning = WEALTH_2ND_LORD_IN_HOUSE[h2LordPos.house]?.mr || '';
    parts.push(
      `संचित संपत्तीचा २ रा भाव ${sName(h2Sign, 'mr')} असून त्याचा स्वामी ${pName(h2Lord, 'mr')} हा ${h2LordPos.house} व्या भावात (${sName(h2LordPos.sign, 'mr')} - ${h2DignityLabel}) स्थित आहे.`
    );
    if (h2Deb && !h2NbResult.hasBhanga) {
      parts.push(
        `द्वितीयेश नीच राशीत असल्याने संचित धनामध्ये चढ-उतार किंवा अनपेक्षित खर्चाचा धोका संभवतो; बचतीचे कठोर नियोजन आवश्यक आहे.`
      );
    } else if (h2Deb && h2NbResult.hasBhanga) {
      parts.push(
        `द्वितीयेश नीच राशीत असला तरी नीचभंग सक्रिय आहे (${h2NbResult.reasonMr}), ज्यामुळे सुरुवातीच्या बचतीच्या अडचणींवर मात करून स्थिर मालमत्ता निर्माण होते.`
      );
    } else if (h2Enemy) {
      parts.push(
        `द्वितीयेश शत्रू राशीत असल्याने धनसंचयात काही आव्हाने जाणवू शकतात; खर्चावर नियंत्रण ठेवणे हिताचे ठरेल.`
      );
    } else {
      parts.push(`यामुळे ${h2Meaning}`);
    }

    // 2. 11th Lord Analysis
    const h11Meaning = GAINS_11TH_LORD_IN_HOUSE[h11LordPos.house]?.mr || '';
    parts.push(
      `उत्पन्न व लाभाचा ११ वा भाव ${sName(h11Sign, 'mr')} राशीत असून स्वामी ${pName(h11Lord, 'mr')} हा ${h11LordPos.house} व्या भावात (${sName(h11LordPos.sign, 'mr')} - ${h11DignityLabel}) आहे.`
    );
    if (h11Deb && !h11NbResult.hasBhanga) {
      parts.push(
        `लाभाचा स्वामी नीच राशीत असल्याने नियमित उत्पन्नात अडथळे किंवा नफ्यामध्ये विलंब होऊ शकतो; जोखमीच्या गुंतवणुकीत अत्यंत सावधगिरी बाळगावी.`
      );
    } else if (h11Deb && h11NbResult.hasBhanga) {
      parts.push(
        `११ व्या भावाचा स्वामी नीच राशीत असला तरी नीचभंग योग उपस्थित आहे (${h11NbResult.reasonMr}); सुरुवातीचे चढ-उतार अनुभवानंतर स्थिर आर्थिक लाभात रूपांतरित होतात.`
      );
    } else if (h11Enemy) {
      parts.push(
        `११ वा स्वामी शत्रू राशीत असल्याने नफा मिळवण्यासाठी अतिरिक्त परिश्रम करावे लागतील.`
      );
    } else {
      parts.push(`${h11Meaning}`);
    }

    // 3. Occupants and Aspects
    if (h2Planets.length > 0 || h11Planets.length > 0) {
      const occList = [...h2Planets.map(p => `${pName(p, 'mr')} (२ रा भाव)`), ...h11Planets.map(p => `${pName(p, 'mr')} (११ वा भाव)`)];
      parts.push(`धन व लाभ स्थानात ${occList.join(', ')} असल्याने आर्थिक प्रवाहाला विशिष्ट दिशा मिळते.`);
    }
    if (wealthAspects.length > 0) {
      parts.push(`धन भावांवर ${wealthAspects.map(p => pName(p, 'mr')).join(', ')} ची दृष्टी आर्थिक स्थैर्याला प्रभावित करते.`);
    }

    // 4. Yogas
    if (activeWealthYogas.length > 0) {
      parts.push(`कुंडलीत ${activeWealthYogas.map(y => y.name).join(', ')} सक्रिय असून दीर्घकालीन संपत्ती निर्मितीस पाठबळ देतात.`);
    }

    // 5. Dasha
    const dashaNote = synthesizeDashaPeriodNote([2, 11], chart, 'mr');
    if (dashaNote) parts.push(dashaNote);
  } else {
    // English Synthesis
    // 1. 2nd Lord Analysis
    const h2Meaning = WEALTH_2ND_LORD_IN_HOUSE[h2LordPos.house]?.en || '';
    parts.push(
      `Accumulated wealth (2nd house in ${sName(h2Sign, 'en')}) is governed by ${pName(h2Lord, 'en')}, placed in House ${h2LordPos.house} in ${sName(h2LordPos.sign, 'en')} (${h2DignityLabel} dignity).`
    );
    if (h2Deb && !h2NbResult.hasBhanga) {
      parts.push(
        `Because the 2nd lord is in debilitation, asset accumulation faces fluctuations and unexpected outflow; systematic budgeting and liquid reserves are vital.`
      );
    } else if (h2Deb && h2NbResult.hasBhanga) {
      parts.push(
        `While the 2nd lord is debilitated, Neecha Bhanga conditions are active (${h2NbResult.reasonEn}), helping overcome early savings hurdles and stabilizing wealth over time.`
      );
    } else if (h2Enemy) {
      parts.push(
        `With the 2nd lord occupying an enemy sign, wealth accumulation encounters friction and competing expenditure, requiring prudent money management.`
      );
    } else {
      parts.push(`This ${h2Meaning}`);
    }

    // 2. 11th Lord Analysis
    const h11Meaning = GAINS_11TH_LORD_IN_HOUSE[h11LordPos.house]?.en || '';
    parts.push(
      `Gains and cash-flow (11th house in ${sName(h11Sign, 'en')}) are ruled by ${pName(h11Lord, 'en')} in House ${h11LordPos.house} in ${sName(h11LordPos.sign, 'en')} (${h11DignityLabel} dignity).`
    );
    if (h11Deb && !h11NbResult.hasBhanga) {
      parts.push(
        `With the 11th lord in debilitation, incoming profits and returns on enterprise face erratic timing or authority friction; avoid speculative schemes.`
      );
    } else if (h11Deb && h11NbResult.hasBhanga) {
      parts.push(
        `Although the 11th lord is debilitated, Neecha Bhanga is present (${h11NbResult.reasonEn}); initial income turbulence or delays in gains transform through discipline into dependable financial returns.`
      );
    } else if (h11Enemy) {
      parts.push(
        `The 11th lord situated in an enemy sign requires consistent hard work to realize peak commercial profits.`
      );
    } else {
      parts.push(`${h11Meaning}`);
    }

    // 3. Occupants and Aspects
    if (h2Planets.length > 0 || h11Planets.length > 0) {
      const occList = [...h2Planets.map(p => `${pName(p, 'en')} in 2nd`), ...h11Planets.map(p => `${pName(p, 'en')} in 11th`)];
      parts.push(`Financial houses are occupied by ${occList.join(', ')}, shaping your monetization avenues.`);
    }
    if (wealthAspects.length > 0) {
      parts.push(`Planetary aspects from ${wealthAspects.map(p => pName(p, 'en')).join(', ')} influence your liquidity patterns.`);
    }

    // 4. Yogas
    if (activeWealthYogas.length > 0) {
      parts.push(`Notable wealth combinations include ${activeWealthYogas.map(y => y.name).join(', ')}.`);
    }

    // 5. Dasha
    const dashaNote = synthesizeDashaPeriodNote([2, 11], chart, 'en');
    if (dashaNote) parts.push(dashaNote);
  }

  return {
    icon: 'wealth',
    title: lang === 'mr' ? 'धनसंपत्ती व आर्थिक स्थिती' : 'Wealth & Resources',
    headline,
    body: parts.join(' '),
    level,
    targetTab: 'yogas',
  };
}

// ─── 3. RELATIONSHIPS & MARRIAGE SYNTHESIS ────────────────────────────────────

export function synthesizeRelationships(chart: KundaliChart, lang: 'en' | 'mr' = 'en'): LifeTheme {
  const h7 = chart.houses[6]; // 7th house (0-indexed)
  const h7Sign = h7.sign;
  const h7Lord = h7.lord;
  const h7LordPos = chart.planets[h7Lord];
  const h7Planets = h7.planets.filter((p): p is BodyPlanet => p !== 'Ascendant');

  const venusPos = chart.planets.Venus;
  const aspectsOn7 = chart.aspects.filter(a => a.toHouse === 7).map(a => a.fromPlanet);
  const aspectingPlanets = Array.from(new Set(aspectsOn7));

  // Manglik Check
  const manglikDosha = chart.doshas.find(d => d.id === 'manglik');
  const isManglikActive = Boolean(manglikDosha && manglikDosha.isPresent && !manglikDosha.isCancelled);
  const isManglikCancelled = Boolean(manglikDosha && manglikDosha.isPresent && manglikDosha.isCancelled);

  // Dignity checks
  const isDebilitated = h7LordPos.dignity === 'Debilitated';
  const nbResult = isDebilitated ? evaluateNeechaBhanga(h7Lord, chart) : { hasBhanga: false, reasonEn: '', reasonMr: '' };
  const isExalted = h7LordPos.dignity === 'Exalted';
  const isOwnSign = h7LordPos.dignity === 'OwnSign' || h7LordPos.dignity === 'Moolatrikona';
  const isEnemy = h7LordPos.dignity === 'Enemy' || h7LordPos.dignity === 'GreatEnemy';

  // Evaluate Tone Level
  let level: 'positive' | 'caution' | 'neutral' = 'neutral';
  if ((isDebilitated && !nbResult.hasBhanga) || isManglikActive) {
    level = 'caution';
  } else if (isDebilitated && nbResult.hasBhanga) {
    level = 'neutral';
  } else if (isEnemy) {
    level = 'neutral';
  } else if (isExalted || isOwnSign || ['Exalted', 'OwnSign'].includes(venusPos.dignity)) {
    level = 'positive';
  }

  // Build Headline
  let headline = '';
  if (lang === 'mr') {
    if (level === 'caution') {
      headline = 'नातेसंबंधात स्पष्ट संवाद व परस्पर समजूतदारपणा आवश्यक';
    } else if (level === 'positive') {
      headline = `${pName(h7Lord, 'mr')} आणि ${pName('Venus', 'mr')} द्वारे सुसंवादी वैवाहिक योग`;
    } else {
      headline = `${pName(h7Lord, 'mr')} द्वारे परस्पर आदर व सहकार्यात्मक नातेसंबंध`;
    }
  } else {
    if (level === 'caution') {
      headline = 'Partnerships Benefit from Clear Communication & Patience';
    } else if (level === 'positive') {
      headline = `Harmonious Partnership Dynamics via ${pName(h7Lord, 'en')} & Venus`;
    } else {
      headline = `Mutual Respect & Collaborative Balance in Partnerships`;
    }
  }

  // Synthesize Body Paragraphs
  const parts: string[] = [];
  const h7DignityLabel = formatDignityLabel(h7LordPos.dignity, lang);

  if (lang === 'mr') {
    const baseMeaning = REL_7TH_LORD_IN_HOUSE[h7LordPos.house]?.mr || '';
    parts.push(
      `सप्तम भाव (विवाह व भागीदारी) ${sName(h7Sign, 'mr')} राशीत असून स्वामी ${pName(h7Lord, 'mr')} हा ${h7LordPos.house} व्या भावात (${sName(h7LordPos.sign, 'mr')} - ${h7DignityLabel}) स्थित आहे.`
    );

    if (isDebilitated && !nbResult.hasBhanga) {
      parts.push(
        `सप्तमेश नीच राशीत असल्याने जोडीदारासोबत गैरसमज किंवा मतभेद टाळण्यासाठी संयम आणि स्पष्ट संवाद ठेवणे आवश्यक आहे.`
      );
    } else if (isDebilitated && nbResult.hasBhanga) {
      parts.push(
        `सप्तमेश नीच राशीत असला तरी नीचभंग सक्रिय आहे (${nbResult.reasonMr}); विवाहातील सुरुवातीचे मतभेद संवादाने दूर होऊन नातेसंबंध प्रगल्भ होतात.`
      );
    } else if (isEnemy) {
      parts.push(
        `सप्तमेश शत्रू राशीत असल्याने नातेसंबंधात परस्पर तडजोड आणि समजूतदारपणा राखणे आवश्यक राहील.`
      );
    } else {
      parts.push(`या ग्रहस्थितीमुळे ${baseMeaning}`);
    }

    if (h7Planets.length > 0) {
      parts.push(`सप्तम भावात प्रत्यक्ष ${h7Planets.map(p => pName(p, 'mr')).join(', ')} ग्रह असल्याने जोडीदाराच्या स्वभावावर त्यांचा ठळक प्रभाव पडतो.`);
    }
    if (aspectingPlanets.length > 0) {
      parts.push(`सप्तम भावावर ${aspectingPlanets.map(p => pName(p, 'mr')).join(', ')} ची दृष्टी नातेसंबंधातील संवादाला आकार देते.`);
    }

    if (isManglikActive) {
      parts.push(`कुंडलीत मांगलिक प्रभाव असल्याने वैवाहिक सुसंवादात घाईगडबड न करता संयम बाळगणे हिताचे ठरते.`);
    } else if (isManglikCancelled) {
      parts.push(`कुंडलीतील मांगलिक प्रभाव शास्त्रीय नियमांनुसार निवारित झाल्यामुळे वैवाहिक सौख्याला बळ मिळते.`);
    }

    const dashaNote = synthesizeDashaPeriodNote(7, chart, 'mr');
    if (dashaNote) parts.push(dashaNote);
  } else {
    const baseMeaning = REL_7TH_LORD_IN_HOUSE[h7LordPos.house]?.en || '';
    parts.push(
      `Your 7th house of marriage and partnership is in ${sName(h7Sign, 'en')}, governed by ${pName(h7Lord, 'en')}, placed in House ${h7LordPos.house} in ${sName(h7LordPos.sign, 'en')} (${h7DignityLabel} dignity).`
    );

    if (isDebilitated && !nbResult.hasBhanga) {
      parts.push(
        `Because the 7th lord is debilitated, relationships require extra mindfulness, emotional transparency, and avoiding unexpressed assumptions.`
      );
    } else if (isDebilitated && nbResult.hasBhanga) {
      parts.push(
        `Although the 7th lord is debilitated, Neecha Bhanga conditions are present (${nbResult.reasonEn}), helping partnerships evolve into deep mutual maturity after early adjustments.`
      );
    } else if (isEnemy) {
      parts.push(
        `Because the 7th lord occupies an enemy sign, partnership balance thrives on conscious communication and mutual respect for differences.`
      );
    } else {
      parts.push(`This placement ${baseMeaning}`);
    }

    if (h7Planets.length > 0) {
      parts.push(`Occupying the 7th house, ${h7Planets.map(p => pName(p, 'en')).join(', ')} directly influences your partner's disposition and joint dynamics.`);
    }
    if (aspectingPlanets.length > 0) {
      parts.push(`Aspects on the 7th house from ${aspectingPlanets.map(p => pName(p, 'en')).join(', ')} shape marital collaboration.`);
    }

    if (isManglikActive) {
      parts.push(`Active Manglik considerations suggest mutual patience and avoiding impulsive confrontations in domestic life.`);
    } else if (isManglikCancelled) {
      parts.push(`Classical cancellation conditions neutralize Manglik dosha, protecting relationship harmony.`);
    }

    const dashaNote = synthesizeDashaPeriodNote(7, chart, 'en');
    if (dashaNote) parts.push(dashaNote);
  }

  return {
    icon: 'relationships',
    title: lang === 'mr' ? 'नातेसंबंध व वैवाहिक जीवन' : 'Relationships & Partnerships',
    headline,
    body: parts.join(' '),
    level,
    targetTab: 'effects',
  };
}

// ─── 4. HEALTH & VITALITY SYNTHESIS ───────────────────────────────────────────

export function synthesizeHealthVitality(chart: KundaliChart, lang: 'en' | 'mr' = 'en'): LifeTheme {
  const h1 = chart.houses[0]; // Lagna (Tanu Bhava)
  const h6 = chart.houses[5]; // 6th house (Roga Bhava)

  const lagnaLord = h1.lord;
  const lagnaLordPos = chart.planets[lagnaLord];

  const h6Planets = h6.planets.filter((p): p is BodyPlanet => p !== 'Ascendant');
  const naturalMaleficsIn6 = h6Planets.filter(p => ['Mars', 'Saturn', 'Sun', 'Rahu'].includes(p));

  const isLagnaLordDeb = lagnaLordPos.dignity === 'Debilitated';
  const isLagnaLordStrong = ['Exalted', 'OwnSign', 'Moolatrikona'].includes(lagnaLordPos.dignity);

  // Sade Sati check
  const sadeSati = chart.doshas.find(d => d.id === 'sade_sati');
  const isSadeSatiActive = Boolean(sadeSati && sadeSati.isPresent);

  let level: 'positive' | 'caution' | 'neutral' = 'neutral';
  if (isLagnaLordDeb || isSadeSatiActive) {
    level = 'caution';
  } else if (isLagnaLordStrong || naturalMaleficsIn6.length > 0) {
    level = 'positive';
  }

  let headline = '';
  if (lang === 'mr') {
    if (level === 'positive') {
      headline = `${pName(lagnaLord, 'mr')} बळावर उत्तम शारीरिक ऊर्जा व प्रतिकारशक्ती`;
    } else if (level === 'caution') {
      headline = 'नियमित दिनचर्या, विश्रांती व आरोग्याची काळजी घेणे आवश्यक';
    } else {
      headline = 'संतुलित जीवनशैली व योग्य पोषणाने आरोग्य स्थैर्य';
    }
  } else {
    if (level === 'positive') {
      headline = `Robust Vitality & Immune Resilience via ${pName(lagnaLord, 'en')}`;
    } else if (level === 'caution') {
      headline = 'Mindful Wellness Discipline & Stress Management Advised';
    } else {
      headline = 'Balanced Physical Constitution Requiring Steady Habits';
    }
  }

  const parts: string[] = [];
  const lagnaLordDignity = formatDignityLabel(lagnaLordPos.dignity, lang);

  if (lang === 'mr') {
    parts.push(
      `शारीरिक प्रकृतीचा १ ला भाव ${sName(h1.sign, 'mr')} असून लग्नेश ${pName(lagnaLord, 'mr')} हा ${lagnaLordPos.house} व्या भावात (${sName(lagnaLordPos.sign, 'mr')} - ${lagnaLordDignity}) आहे.`
    );
    if (isLagnaLordDeb) {
      parts.push(`लग्नेश नीच राशीत असल्याने ऋतुबदल किंवा ताणतणावाच्या वेळी प्रतिकारशक्तीकडे विशेष लक्ष देणे हिताचे राहील.`);
    } else if (isLagnaLordStrong) {
      parts.push(`लग्नेश बलवान असल्याने शरीराची नैसर्गिक सहनशक्ती व आजारातून लवकर सावरण्याची क्षमता उत्तम राहते.`);
    }

    if (naturalMaleficsIn6.length > 0) {
      parts.push(`षष्ठ भावात ${naturalMaleficsIn6.map(p => pName(p, 'mr')).join(', ')} असल्याने रोगप्रतिकारक शक्ती मजबूत राहते आणि आजारांवर मात करता येते.`);
    }

    if (isSadeSatiActive) {
      parts.push(`सध्या साडेसातीचा प्रभाव असल्याने मानसिक शांतता, पुरेशी झोप आणि प्राणायामावर भर द्यावा.`);
    }

    const dashaNote = synthesizeDashaPeriodNote([1, 6], chart, 'mr');
    if (dashaNote) parts.push(dashaNote);
  } else {
    parts.push(
      `Physical constitution is rooted in ${sName(h1.sign, 'en')} Lagna, with ruler ${pName(lagnaLord, 'en')} in House ${lagnaLordPos.house} (${sName(lagnaLordPos.sign, 'en')} - ${lagnaLordDignity} dignity).`
    );
    if (isLagnaLordDeb) {
      parts.push(`With the Lagna lord in debilitation, bodily vitality is sensitive to stress; disciplined sleep schedules and nourishing habits are vital.`);
    } else if (isLagnaLordStrong) {
      parts.push(`A strong Lagna lord confers resilient recuperative powers and an active physical constitution.`);
    }

    if (naturalMaleficsIn6.length > 0) {
      parts.push(`Natural malefics in the 6th house (${naturalMaleficsIn6.map(p => pName(p, 'en')).join(', ')}) classically reinforce immune defenses against acute ailments.`);
    }

    if (isSadeSatiActive) {
      parts.push(`Active Sade Sati transits advise pacing your workload to protect mental equilibrium and nerve stamina.`);
    }

    const dashaNote = synthesizeDashaPeriodNote([1, 6], chart, 'en');
    if (dashaNote) parts.push(dashaNote);
  }

  return {
    icon: 'health',
    title: lang === 'mr' ? 'आरोग्य व शारीरिक ऊर्जा' : 'Health & Vitality',
    headline,
    body: parts.join(' '),
    level,
    targetTab: 'effects',
  };
}

// ─── 5. MAJOR CHART STRENGTH SYNTHESIS ────────────────────────────────────────

export function synthesizeMajorStrength(chart: KundaliChart, lang: 'en' | 'mr' = 'en'): LifeTheme {
  const planetsBody: BodyPlanet[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
  const ranked = [...planetsBody]
    .map(p => ({ planet: p, analysis: chart.planetAnalysis[p] }))
    .filter(x => Boolean(x.analysis))
    .sort((a, b) => b.analysis.strengthScore - a.analysis.strengthScore);

  const top = ranked[0];
  const p = top.planet;
  const pos = chart.planets[p];
  const analysis = top.analysis;
  const digLabel = formatDignityLabel(pos.dignity, lang);

  let headline = '';
  if (lang === 'mr') {
    headline = `${pName(p, 'mr')} — ${analysis.strengthLevel === 'Strong' ? 'अत्यंत प्रभावी शक्तीस्थान' : 'प्रमुख आधारवड ग्रह'}`;
  } else {
    headline = `${pName(p, 'en')} in House ${pos.house} — Primary Pillar of Strength`;
  }

  const parts: string[] = [];
  if (lang === 'mr') {
    parts.push(
      `${pName(p, 'mr')} हा ग्रह तुमच्या कुंडलीत ${pos.house} व्या भावात (${sName(pos.sign, 'mr')} - ${digLabel}) असून सर्वाधिक ${analysis.strengthScore}/100 गुणांसह अत्यंत बलवान आहे.`
    );
    if (analysis.functionalNature === 'Yogakaraka') {
      parts.push(`तुमच्या लग्नासाठी हा विशेष योगकारक ग्रह असल्याने याचे कार्य जीवनात मोठी प्रगती घडवून आणते.`);
    } else if (analysis.isExalted || analysis.isInOwnSign) {
      parts.push(`स्वराशीत किंवा उच्च राशीत असल्याने हा ग्रह आपले नैसर्गिक गुणधर्म सहजतेने प्रकट करतो.`);
    }
    parts.push(`या ग्रहाशी संबंधित गुणधर्मांचा (उदा. निर्णयक्षमता, ज्ञान किंवा कौशल्य) योग्य वापर केल्यास जीवनातील उद्दिष्टे वेगाने साध्य होतील.`);
  } else {
    parts.push(
      `${pName(p, 'en')} occupies House ${pos.house} in ${sName(pos.sign, 'en')} (${digLabel} dignity), leading your chart with a strength score of ${analysis.strengthScore}/100.`
    );
    if (analysis.functionalNature === 'Yogakaraka') {
      parts.push(`Functioning as a Yogakaraka for your Lagna, its positive influence acts as an activating force across life domains.`);
    } else if (analysis.isExalted || analysis.isInOwnSign) {
      parts.push(`Placed in ${digLabel} dignity, it expresses its karakatwas naturally without obstruction.`);
    }
    parts.push(`Anchoring your key decisions in the themes of this planet provides maximum stability and progress.`);
  }

  return {
    icon: 'strength',
    title: lang === 'mr' ? 'कुंडलीतील प्रमुख शक्तीस्थान' : 'Major Chart Strength',
    headline,
    body: parts.join(' '),
    level: 'positive',
    targetTab: 'effects',
  };
}

// ─── 6. CONSCIOUS GROWTH FOCUS SYNTHESIS ──────────────────────────────────────

export function synthesizeGrowthFocus(chart: KundaliChart, lang: 'en' | 'mr' = 'en'): LifeTheme {
  const planetsBody: BodyPlanet[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
  const ranked = [...planetsBody]
    .map(p => ({ planet: p, analysis: chart.planetAnalysis[p] }))
    .filter(x => Boolean(x.analysis))
    .sort((a, b) => a.analysis.strengthScore - b.analysis.strengthScore);

  const weak = ranked[0];
  const p = weak.planet;
  const pos = chart.planets[p];
  const analysis = weak.analysis;
  const digLabel = formatDignityLabel(pos.dignity, lang);

  let headline = '';
  if (lang === 'mr') {
    headline = `${pName(p, 'mr')} — सजगता व लक्ष देण्याची जागा`;
  } else {
    headline = `${pName(p, 'en')} in House ${pos.house} — Conscious Development Focus`;
  }

  const parts: string[] = [];
  if (lang === 'mr') {
    parts.push(
      `${pName(p, 'mr')} हा ग्रह ${pos.house} व्या भावात (${sName(pos.sign, 'mr')} - ${digLabel}) असून याचा गुण ${analysis.strengthScore}/100 आहे.`
    );
    if (pos.dignity === 'Debilitated') {
      parts.push(`हा ग्रह नीच राशीत असल्याने संबंधित विषयात घाईगडबडीने निर्णय घेणे टाळावे आणि पद्धतशीर सवयी जोपासाव्यात.`);
    } else if (pos.isCombust) {
      parts.push(`सूर्याजवळ असल्याने हा ग्रह अस्त झाला आहे; या ग्रहाच्या क्षेत्रांमध्ये स्वतःचे कर्तृत्व सिद्ध करण्यासाठी सातत्यपूर्ण प्रयत्न हवेत.`);
    } else {
      parts.push(`या ग्रहाचे प्रभाव संतुलित करण्यासाठी संयम, शिस्त आणि योग्य जीवनशैलीचे पालन करणे उपयुक्त ठरेल.`);
    }
  } else {
    parts.push(
      `${pName(p, 'en')} is situated in House ${pos.house} in ${sName(pos.sign, 'en')} (${digLabel} dignity), recording a strength index of ${analysis.strengthScore}/100.`
    );
    if (pos.dignity === 'Debilitated') {
      parts.push(`In debilitated dignity, its core significations require conscious cultivation and patience rather than hasty expectations.`);
    } else if (pos.isCombust) {
      parts.push(`Combust by proximity to the Sun, its independent expression is challenged, requiring deliberate effort in its designated areas.`);
    } else {
      parts.push(`Structured mindfulness and positive habit-building in its house matters will balance its expression over time.`);
    }
  }

  return {
    icon: 'growth',
    title: lang === 'mr' ? 'दक्षता व लक्ष देण्याची जागा' : 'Key Growth Focus',
    headline,
    body: parts.join(' '),
    level: 'caution',
    targetTab: 'effects',
  };
}
