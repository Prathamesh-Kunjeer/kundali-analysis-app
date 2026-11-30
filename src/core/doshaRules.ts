// ============================================================
//  DOSHA RULES — Rule-based Dosha detection framework
//  Layer 2 (pure astrological rules, with English & Marathi parity)
// ============================================================

import type { DoshaRule, DoshaResult, ChartContext, Planet } from './models';

// ─── Manglik Dosha ────────────────────────────────────────────────────────────

const manglikDoshaRule: DoshaRule = {
  id: 'manglik', name: 'Manglik (Kuja) Dosha',
  evaluate(ctx): DoshaResult {
    const mars = ctx.getPlanet('Mars');
    const MANGLIK_HOUSES = [1, 2, 4, 7, 8, 12];
    const isManglik = MANGLIK_HOUSES.includes(mars.house);

    const cancellations: string[] = [];
    const cancellationsMr: string[] = [];

    if (isManglik) {
      // 8 Classical Cancellation Rules (Parashara & Mantreshwara)
      if (['Aries', 'Scorpio'].includes(mars.sign)) {
        cancellations.push('Mars in own sign (Aries/Scorpio) — Dosha cancelled');
        cancellationsMr.push('मंगळ स्वराशीत (मेष/वृश्चिक) स्थित आहे — मांगलिक दोषभंग');
      }
      if (mars.sign === 'Capricorn') {
        cancellations.push('Mars exalted in Capricorn — Dosha cancelled');
        cancellationsMr.push('मंगळ मकर राशीत उच्च स्थितीत आहे — मांगलिक दोषभंग');
      }
      if (mars.sign === 'Leo') {
        cancellations.push('Mars in Leo (Sun\'s house, fire dominance) — Dosha cancelled');
        cancellationsMr.push('मंगळ सिंह राशीत (मित्राच्या राशीत) आहे — मांगलिक दोषभंग');
      }
      if (mars.sign === 'Aquarius') {
        cancellations.push('Mars in Aquarius (Saturn exaltation) — Dosha neutralized');
        cancellationsMr.push('मंगळ कुंभ राशीत आहे — मांगलिक दोष निष्प्रभ');
      }
      const lagnaSign = ctx.ascendant.sign;
      if (['Aries', 'Scorpio'].includes(lagnaSign)) {
        cancellations.push(`Lagna is ${lagnaSign} (Mars is Lagna lord) — Dosha cancelled`);
        cancellationsMr.push(`लग्न ${lagnaSign} आहे (मंगळ स्वतः लग्नेश आहे) — मांगलिक दोषभंग`);
      }
      if (ctx.aspects.some(a => a.fromPlanet === 'Jupiter' && a.toHouse === mars.house)) {
        cancellations.push('Jupiter aspects Mars — Dosha significantly reduced');
        cancellationsMr.push('गुरूची मंगळावर शुभ दृष्टी आहे — दोषाची तीव्रता लक्षणीय घटली');
      }
      if (mars.house === 2 && ['Gemini', 'Virgo'].includes(mars.sign)) {
        cancellations.push('Mars in 2nd house in Gemini/Virgo — 2nd house Dosha cancelled');
        cancellationsMr.push('मंगळ दुसऱ्या भावात मिथुन/कन्या राशीत आहे — द्वितीय स्थानाचा दोषभंग');
      }
      const h7 = ctx.getHouse(7);
      const beneficsIn7 = h7.planets.filter(p => ['Jupiter', 'Venus'].includes(p));
      if (beneficsIn7.length > 0) {
        cancellations.push(`Strong benefic (${beneficsIn7.join(', ')}) in 7th house — protects spouse`);
        cancellationsMr.push(`सप्तम भावात शुभ ग्रह (${beneficsIn7.join(', ')}) स्थित असल्याने वैवाहिक सौख्य सुरक्षित`);
      }
    }

    const isCancelled = cancellations.length > 0;
    const severity = !isManglik ? 'Low' : isCancelled ? 'Cancelled' : 'High';

    return {
      id: 'manglik',
      name: 'Manglik (Kuja) Dosha',
      nameMr: 'मांगलिक (कुज) दोष',
      isPresent: isManglik,
      severity,
      description: isManglik
        ? `Mars (Mangal) is in house ${mars.house} (${mars.sign}) — one of the classical Manglik houses (1, 2, 4, 7, 8, 12).`
        : `Mars (house ${mars.house}) is not in a Manglik house. No Manglik Dosha.`,
      descriptionMr: isManglik
        ? `मंगळ भाव ${mars.house} (${mars.sign}) मध्ये स्थित आहे — जे पारंपरिक मांगलिक स्थानांपैकी (१, २, ४, ७, ८, १२) एक मानले जाते.`
        : `मंगळ भाव ${mars.house} मध्ये असून तो मांगलिक स्थानात नाही. पत्रिकेत मांगलिक दोष आढळत नाही.`,
      planetsInvolved: ['Mars'],
      housesInvolved: [mars.house],
      cancellations,
      cancellationsMr,
      isCancelled,
      effects: isManglik && !isCancelled
        ? 'Potential tension in marriage, delay in matrimony, possible health issues for spouse if unchecked. Remedies strongly advised before marriage.'
        : isManglik && isCancelled
        ? 'Manglik Dosha is present but cancelled by one or more classical exceptions. Marriage is generally considered safe.'
        : 'No significant Mars-related dosha in marriage context.',
      effectsMr: isManglik && !isCancelled
        ? 'वैवाहिक जीवनात मतभेद, विवाहासाठी काहीसा विलंब किंवा जोडीदाराच्या आरोग्याची काळजी संभवते. विवाहापूर्वी योग्य उपाय करणे श्रेयस्कर ठरते.'
        : isManglik && isCancelled
        ? 'पत्रिकेत मंगळाचे मांगलिक स्थान असले तरी पारंपरिक ज्योतिषीय नियमांनुसार त्याचा पूर्ण दोषभंग झाला आहे. विवाह सामान्यतः सुरक्षित मानला जातो.'
        : 'विवाहाच्या संदर्भात पत्रिकेत कोणताही मंगळविषयक अडथळा किंवा दोष नाही.',
      remedies: isManglik && !isCancelled
        ? [
            'Kumbh Vivah (symbolic marriage with a peepal tree or clay pot) before actual marriage',
            'Mangal Stotra recitation daily',
            'Red coral (Moonga) worn in copper on Tuesday',
            'Chant: "Om Angarakaya Namah" 108 times on Tuesdays',
            'Donate red lentils (masoor dal), copper utensils on Tuesdays',
          ]
        : [],
      remediesMr: isManglik && !isCancelled
        ? [
            'विवाहापूर्वी पारंपरिक कुंभविवाह किंवा विष्णू-तुळशी विवाह विधी करणे',
            'दररोज किंवा मंगळवारी मंगळ स्तोत्र / ऋणमोचन स्तोत्राचे पठण करणे',
            'मंगळवारी योग्य ज्योतिषीय सल्ल्याने तांब्यात पोवळे (Coral) धारण करणे',
            'मंगळवारी १०८ वेळा "ॐ अं अंगारकाय नमः" या मंत्राचा जप करणे',
            'मंगळवारी गरजू व्यक्तीला मसूर डाळ, गूळ किंवा तांब्याची भांडी दान करणे',
          ]
        : [],
    };
  }
};

// ─── Kaal Sarp Dosha ─────────────────────────────────────────────────────────

const KAAL_SARP_TYPES = [
  'Anant', 'Kulik', 'Vasuki', 'Shankhpal', 'Padma',
  'Mahapadma', 'Takshak', 'Karkotak', 'Shankhachur',
  'Ghatak', 'Vishadhar', 'Sheshnag'
];

const KAAL_SARP_TYPES_MR: Record<string, string> = {
  Anant: 'अनंत', Kulik: 'कुलिक', Vasuki: 'वासुकी', Shankhpal: 'शंखपाल',
  Padma: 'पद्म', Mahapadma: 'महापद्म', Takshak: 'तक्षक', Karkotak: 'कर्कोटक',
  Shankhachur: 'शंखचूड', Ghatak: 'घातक', Vishadhar: 'विषधर', Sheshnag: 'शेषनाग'
};

const kaalSarpDoshaRule: DoshaRule = {
  id: 'kaal_sarp', name: 'Kaal Sarp Dosha',
  evaluate(ctx): DoshaResult {
    const rahu = ctx.getPlanet('Rahu');
    const ketu = ctx.getPlanet('Ketu');
    const rahuHouse = rahu.house;
    const ketuHouse = ketu.house;

    const BODY_PLANETS: Planet[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

    function isBetweenRahuKetu(planetHouse: number): boolean {
      const houses: number[] = [];
      let h = rahuHouse;
      while (h !== ketuHouse) {
        h = (h % 12) + 1;
        if (h !== ketuHouse) houses.push(h);
      }
      return houses.includes(planetHouse);
    }

    const allBetween = BODY_PLANETS.every(p => {
      const ph = ctx.getPlanet(p).house;
      return ph !== rahuHouse && ph !== ketuHouse && isBetweenRahuKetu(ph);
    });

    const cancellations: string[] = [];
    const cancellationsMr: string[] = [];
    let hasKaalSarp = false;
    let direction: 'Ascending (Savya)' | 'Descending (Apasavya)' | null = null;

    if (allBetween) {
      hasKaalSarp = true;
      direction = 'Ascending (Savya)';

      const conjunctNode = BODY_PLANETS.filter(p => {
        const ph = ctx.getPlanet(p).house;
        return ph === rahuHouse || ph === ketuHouse;
      });
      if (conjunctNode.length > 0) {
        cancellations.push(`${conjunctNode.join(', ')} conjunct Rahu/Ketu — Kaal Sarp broken`);
        cancellationsMr.push(`राहू/केतू सोबत ${conjunctNode.join(', ')} ग्रह युती करत असल्याने कालसर्पाचा पाश तुटला आहे`);
      }
      const lagnaLord = ctx.houseLord(1);
      const lagnaLordPos = ctx.getPlanet(lagnaLord);
      if ([1,4,5,7,9,10].includes(lagnaLordPos.house)) {
        cancellations.push(`Lagna lord (${lagnaLord}) in strong house — mitigating factor`);
        cancellationsMr.push(`लग्नेश (${lagnaLord}) केंद्र किंवा त्रिकोणात बलवान असल्याने दोषाचा प्रभाव बराच कमी होतो`);
      }
      if ([1,4,7,10].includes(ctx.getPlanet('Jupiter').house)) {
        cancellations.push('Jupiter in Kendra — Dosha partially mitigated');
        cancellationsMr.push('गुरू केंद्र भावात बलवान असल्याने दोषाचा परिहार होतो');
      }
    }

    const typeIndex = (rahuHouse - 1) % 12;
    const serpentType = KAAL_SARP_TYPES[typeIndex];
    const serpentTypeMr = KAAL_SARP_TYPES_MR[serpentType] || serpentType;

    return {
      id: 'kaal_sarp',
      name: 'Kaal Sarp Dosha',
      nameMr: 'कालसर्प दोष',
      isPresent: hasKaalSarp,
      severity: !hasKaalSarp ? 'Low' : cancellations.length > 0 ? 'Medium' : 'High',
      description: hasKaalSarp
        ? `All 7 planets are hemmed between Rahu (house ${rahuHouse}) and Ketu (house ${ketuHouse}). Type: ${serpentType} Kaal Sarp (${direction}).`
        : `Planets are not all hemmed between Rahu and Ketu. No Kaal Sarp Dosha.`,
      descriptionMr: hasKaalSarp
        ? `सर्व ७ प्रमुख ग्रह राहू (भाव ${rahuHouse}) आणि केतू (भाव ${ketuHouse}) यांच्या दरम्यान बंदिस्त आहेत. प्रकार: ${serpentTypeMr} कालसर्प योग.`
        : `सर्व ग्रह राहू आणि केतू यांच्या एकाच अक्षावर बंदिस्त नाहीत. पत्रिकेत कालसर्प दोष नाही.`,
      planetsInvolved: ['Rahu', 'Ketu'],
      housesInvolved: hasKaalSarp ? [rahuHouse, ketuHouse] : [],
      cancellations,
      cancellationsMr,
      isCancelled: cancellations.some(c => c.includes('broken')),
      effects: hasKaalSarp
        ? `${serpentType} Kaal Sarp: recurring obstacles in life areas of Rahu-Ketu axis (houses ${rahuHouse} and ${ketuHouse}). Struggles followed by sudden rises. Strong spiritual inclination.`
        : 'No Kaal Sarp Dosha.',
      effectsMr: hasKaalSarp
        ? `${serpentTypeMr} कालसर्प योग: प्रारंभी प्रयत्नांना विलंब, जीवनात चढ-उतार आणि संघर्षातून यशाची निर्मिती. जीवनाच्या उत्तरार्धात प्रबळ आध्यात्मिक प्रगती व स्थैर्य.`
        : 'पत्रिकेत कालसर्प दोषाचा कोणताही प्रभाव नाही.',
      remedies: hasKaalSarp ? [
        'Perform Kaal Sarp Shanti puja at Tryambakeshwar, Nasik or Ujjain',
        'Offer silver snake pair at Shiva temple on Nag Panchami',
        'Recite Maha Mrityunjaya Mantra 108 times daily',
        'Fast on Nag Panchami',
        'Donate black sesame seeds on Saturdays',
      ] : [],
      remediesMr: hasKaalSarp ? [
        'त्र्यंबकेश्वर (नाशिक) किंवा उज्जैन येथे शास्त्रोक्त कालसर्प शांती पूजा करणे',
        'नागपंचमीला शिवमंदिरात चांदीची नाग-नागीण जोडी अर्पण करणे व दुग्धाभिषेक करणे',
        'दररोज १०८ वेळा महामृत्युंजय मंत्राचा जप करणे',
        'नागपंचमीचे व्रत व कुलदेवतेची नियमित उपासना करणे',
        'शनिवारी काळे तीळ, उडीद किंवा काळे वस्त्र गरजूंना दान करणे',
      ] : [],
    };
  }
};

// ─── Shani Sade Sati ─────────────────────────────────────────────────────────

const sadeSatiRule: DoshaRule = {
  id: 'sade_sati', name: 'Shani Sade Sati / Dhaiya',
  evaluate(ctx): DoshaResult {
    const moon = ctx.getPlanet('Moon');
    const saturn = ctx.getPlanet('Saturn');
    const moonHouse = moon.house;
    const saturnHouse = saturn.house;

    const distFromMoon = ((saturnHouse - moonHouse + 12) % 12) + 1;
    const isSadeSati = [12, 1, 2].includes(distFromMoon);
    const isDhaiya = [4, 8].includes(distFromMoon);

    let phase = 'None';
    let phaseMr = 'नाही';
    if (isSadeSati) {
      if (distFromMoon === 12) {
        phase = 'Rising (1st Phase)';
        phaseMr = 'आरंभ / पहिली फेरी (१२ वे स्थान)';
      } else if (distFromMoon === 1) {
        phase = 'Peak (2nd Phase)';
        phaseMr = 'मध्यम / शिखर फेरी (१ ले स्थान)';
      } else if (distFromMoon === 2) {
        phase = 'Setting (3rd Phase)';
        phaseMr = 'उतरती / अंतिम फेरी (२ रे स्थान)';
      }
    } else if (isDhaiya) {
      if (distFromMoon === 4) {
        phase = 'Kantaka Dhaiya (4th from Moon)';
        phaseMr = 'कंटक शनी अडीचकी (चंद्रापासून ४ थे स्थान)';
      } else {
        phase = 'Ashtama Dhaiya (8th from Moon)';
        phaseMr = 'अष्टम शनी अडीचकी (चंद्रापासून ८ वे स्थान)';
      }
    }

    const isActive = isSadeSati || isDhaiya;
    const cancellations: string[] = [];
    const cancellationsMr: string[] = [];
    if (isActive && saturn.dignity === 'Exalted') {
      cancellations.push('Saturn exalted — effects significantly reduced');
      cancellationsMr.push('शनी उच्च राशीत असल्याने अशुभ प्रभाव लक्षणीय कमी होतो');
    }
    if (isActive && saturn.dignity === 'OwnSign') {
      cancellations.push('Saturn in own sign — effects reduced');
      cancellationsMr.push('शनी स्वराशीत असल्याने प्रतिकूल प्रभाव सौम्य राहतो');
    }
    if (isActive && ctx.aspects.some(a => a.fromPlanet === 'Jupiter' && a.toHouse === saturnHouse)) {
      cancellations.push('Jupiter aspects Saturn — malefic effects mitigated');
      cancellationsMr.push('गुरूची शनीवर दृष्टी असल्याने दोषाचे निवारण होते');
    }

    return {
      id: 'sade_sati',
      name: 'Shani Sade Sati / Dhaiya',
      nameMr: 'शनि साडेसाती / अडीचकी (ढिय्या)',
      isPresent: isActive,
      severity: !isActive ? 'Low' : isSadeSati ? 'High' : 'Medium',
      description: isActive
        ? `Saturn (house ${saturnHouse}, ${saturn.sign}) is ${distFromMoon}th from Moon's natal sign (house ${moonHouse}, ${moon.sign}). ${phase} active.`
        : `Saturn (house ${saturnHouse}) is not in 12th, 1st, or 2nd from Moon (house ${moonHouse}). No Sade Sati or Dhaiya.`,
      descriptionMr: isActive
        ? `शनि (भाव ${saturnHouse}, ${saturn.sign}) हा जन्म चंद्रापासून (भाव ${moonHouse}, ${moon.sign}) ${distFromMoon} व्या स्थानात आहे. सध्या ${phaseMr} सुरू आहे.`
        : `शनि जन्म चंद्रापासून १२, १ किंवा २ व्या स्थानात नाही. सध्या साडेसाती किंवा अडीचकीचा प्रभाव नाही.`,
      planetsInvolved: ['Saturn', 'Moon'],
      housesInvolved: isActive ? [saturnHouse, moonHouse] : [],
      cancellations,
      cancellationsMr,
      isCancelled: false,
      effects: isActive
        ? `${phase}: ${isSadeSati ? 'Sade Sati brings testing of patience, health challenges for native and mother, career obstacles, and forced transformation over ~7.5 years.' : 'Dhaiya brings a ~2.5 year period of pressure in the house axis involved.'}`
        : 'No current Saturn transit affliction on Moon.',
      effectsMr: isActive
        ? `${phaseMr}: ${isSadeSati ? 'साडेसाती हा संयम, शिस्त व कष्टांचा काळ असतो. कामात विलंब व जबाबदाऱ्या वाढल्या तरी प्रामाणिक परिश्रमातून दीर्घकालीन प्रगती होते.' : 'अडीचकीच्या काळात संबंधित भावांच्या संदर्भात काही तणाव जाणवू शकतो, संयमाने मार्ग काढावा.'}`
        : 'सध्या जन्म चंद्रावर शनीचा कोणताही प्रतिकूल प्रभाव नाही.',
      remedies: isActive ? [
        'Shani Mantra: "Om Praam Preem Praum Sah Shanaischaraya Namah" — 108 times on Saturdays',
        'Light sesame oil lamp in Shani temple on Saturdays',
        'Donate black sesame, mustard oil, and blue cloth on Saturdays',
        'Visit Shani Shingnapur or Tirunallar Sanisvara temple',
        'Read Shani Stotra / Hanuman Chalisa daily',
        'Feed crows black sesame and mustard oil',
      ] : [],
      remediesMr: isActive ? [
        'शनिवारी शनी मंत्र: "ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः" १०८ वेळा जप करणे',
        'शनिवारी संध्याकाळी शनी मंदिरात तिळाच्या तेलाचा दिवा लावणे',
        'शनिवारी काळे तीळ, मोहरीचे तेल किंवा काळे वस्त्र गरजूंना दान करणे',
        'शनिशिंगणापूर किंवा कोणत्याही शनी मंदिरात जाऊन दर्शन घेणे',
        'दररोज हनुमान चालीसा किंवा दशरथकृत शनी स्तोत्राचे पठण करणे',
        'मुक्या प्राण्यांना, कावळ्यांना भाकरी किंवा काळे तीळ खाऊ घालणे',
      ] : [],
    };
  }
};

// ─── Dosha Rule Registry ─────────────────────────────────────────────────────

export const DOSHA_RULES: DoshaRule[] = [
  manglikDoshaRule,
  kaalSarpDoshaRule,
  sadeSatiRule,
];

/** Evaluate all dosha rules against a chart context */
export function detectAllDoshas(ctx: ChartContext): DoshaResult[] {
  const results: DoshaResult[] = [];
  for (const rule of DOSHA_RULES) {
    try {
      results.push(rule.evaluate(ctx));
    } catch {
      // Skip rule on error
    }
  }
  return results;
}
