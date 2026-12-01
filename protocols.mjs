export const sources = {
  burn: ['British Red Cross', 'https://www.redcross.org.uk/first-aid/learn-first-aid/burns'],
  heart: ['American Heart Association', 'https://www.heart.org/en/about-us/heart-attack-and-stroke-symptoms'],
  co: ['St John Ambulance', 'https://www.sja.org.uk/first-aid-advice/carbon-monoxide-poisoning/'],
  hair: ['American Academy of Dermatology', 'https://www.aad.org/public/everyday-care/hair-scalp-care/hair/habits-that-damage-hair'],
  acne: ['American Academy of Dermatology', 'https://www.aad.org/public/diseases/acne/skin-care/tips'],
};
export const protocol = {
  co: {
    emergency: true, title: 'Possible carbon monoxide exposure',
    en: [['urgent','Get everyone outside into fresh air now. Once outside, call 112 and mention possible carbon monoxide exposure.'],['firm','Do not stay to open windows or turn off the angithi. Do not go back inside until emergency responders say it is safe.']],
    hi: [['urgent','सभी लोग अभी बाहर खुली हवा में निकलें। बाहर पहुँचकर एक एक दो पर कॉल करें और कार्बन मोनोऑक्साइड का शक बताएं।'],['firm','खिड़की खोलने या अंगीठी बुझाने के लिए अंदर न रुकें। बचाव दल के कहने तक वापस अंदर न जाएं।']],
    mix: [['urgent','सबको अभी बाहर fresh air में ले जाइए। बाहर से एक एक दो पर call करें और possible carbon monoxide exposure बताएं।'],['firm','अंगीठी बुझाने या window खोलने के लिए अंदर मत रुकिए। Emergency team की अनुमति तक वापस मत जाइए।']],
  },
  heart: {
    emergency: true, title: 'Possible cardiac emergency',
    en: [['urgent','These symptoms could be a heart attack. Call 112 now, even if they improve. Keep the person resting and follow the dispatcher’s instructions.'],['firm','Do not wait or let the person drive themselves.']],
    hi: [['urgent','ये दिल के दौरे के लक्षण हो सकते हैं। अभी एक एक दो पर कॉल करें, भले ही लक्षण कम हो जाएं। मरीज को आराम करने दें और फोन पर मिले निर्देश मानें।'],['firm','इंतजार न करें और मरीज को खुद गाड़ी चलाने न दें।']],
    mix: [['urgent','ये heart attack के signs हो सकते हैं। Symptoms कम भी हों तो अभी एक एक दो पर call करें। मरीज को आराम करने दें और dispatcher के निर्देश मानें।'],['firm','Wait मत करें। मरीज को खुद drive मत करने दें।']],
  },
  urgent: {
    emergency: true, title: 'Emergency assistance',
    en: [['urgent','Call 112 now and follow the emergency dispatcher’s instructions.']],
    hi: [['urgent','अभी एक एक दो पर कॉल करें और आपातकालीन ऑपरेटर के निर्देश मानें।']],
    mix: [['urgent','अभी एक एक दो पर call करें और emergency dispatcher के instructions मानें।']],
  },
  burn: {
    title: 'Cooling a kitchen burn', follow: ['the burn', 'जलने की चोट', 'burn'],
    en: [['calm','Put the burn under cool running water for 20 minutes. Remove rings and nearby clothing if they are not stuck to the skin.'],['firm','Do not put ice, toothpaste, ghee or creams on a burn.'],['calm','Get medical advice for a hand burn, especially if it blisters or affects movement. Get urgent care for a large, deep, electrical or chemical burn. Say “start cooling timer” when you begin.']],
    hi: [['calm','जले हिस्से को बीस मिनट तक ठंडे बहते पानी के नीचे रखें। अंगूठी और पास के कपड़े हटा दें, लेकिन त्वचा से चिपकी चीज न खींचें।'],['firm','जले पर बर्फ, टूथपेस्ट, घी या क्रीम बिल्कुल न लगाएं।'],['calm','हाथ जलने पर चिकित्सा सलाह लें, खासकर छाले हों या हाथ हिलाने में दिक्कत हो। बड़ी, गहरी, बिजली या रसायन से हुई चोट में तुरंत चिकित्सा मदद लें। पानी शुरू करते ही बोलें, टाइमर शुरू करो।']],
    mix: [['calm','Burn को बीस मिनट तक cool running water के नीचे रखें। Ring और पास के कपड़े निकालें, लेकिन skin से चिपकी चीज मत खींचें।'],['firm','बर्फ, toothpaste, घी या cream बिल्कुल मत लगाइए।'],['calm','Hand burn के लिए medical advice लें, खासकर blister हो या हाथ हिलाने में दिक्कत हो। बड़ी, गहरी, electrical या chemical burn में urgent care लें। पानी शुरू करके बोलिए, start cooling timer।']],
  },
  hair: {
    title: 'Gentle care for hair fall', follow: ['hair fall', 'बाल झड़ने की परेशानी', 'hair fall'],
    en: [['friendly','Start with gentle hair care. Use conditioner after washing, go easy on hot styling tools and avoid tight hairstyles that pull on the scalp. If the loss is sudden, patchy or continuing, a dermatologist can help find the cause.']],
    hi: [['friendly','बालों की देखभाल हल्के हाथों से करें। धोने के बाद कंडीशनर लगाएं। गर्म उपकरण और बाल कसकर बांधने से बचें। बाल अचानक, जगह-जगह या लगातार झड़ रहे हों तो त्वचा विशेषज्ञ से मिलें।']],
    mix: [['friendly','Gentle hair care से शुरू करें। Wash के बाद conditioner लगाएं और heat styling व tight hairstyles कम करें। अगर hair fall अचानक, patches में या लगातार हो रहा है, तो dermatologist से मिलें।']],
  },
  acne: {
    title: 'A gentle routine for pimples', follow: ['the pimples', 'मुंहासों की परेशानी', 'pimples'],
    en: [['friendly','Wash gently up to twice a day and after sweating. Use a gentle cleanser and products labelled non-comedogenic. Avoid scrubbing or squeezing pimples. A dermatologist can help if they are painful, persistent or leaving scars.']],
    hi: [['friendly','दिन में दो बार तक और पसीने के बाद चेहरा हल्के क्लींजर से धोएं। रोमछिद्र बंद न करने वाले उत्पाद चुनें। चेहरे को रगड़ें नहीं और दाने न फोड़ें। दर्द, दाग या लगातार मुंहासे हों तो त्वचा विशेषज्ञ से मिलें।']],
    mix: [['friendly','दिन में दो बार तक और sweating के बाद gentle cleanser से face wash करें। Non-comedogenic products चुनें। Pimples को scrub या squeeze मत करें। दर्द, scars या लगातार acne हो तो dermatologist से मिलें।']],
  },
};
const co = /ang[iy]th[iy]|ang[ei]+th[iy]|अंगीठी|अँगीठी|अंगिठी|carbon monoxide|कार्बन मोनो|(?:charcoal|coal|कोयल[ेा]|koyl[ae]|generator).*(?:indoors|room|कमर|band|closed)|(?:closed|band|बंद|room|कमर).*(?:charcoal|coal|कोयल[ेा]|koyl[ae]|generator)/i;
const sweat = /sweat|perspir|pasi?n[ae]|paseen|पसीन|पसिन/i;
const upper = /shoulder|kandh|कंध|कन्ध|jaw|जबड़|arm pain|arm discomfort|बांह|बाँह/i;
const chest = /heart attack|cardiac|दिल का दौरा|हार्ट अटैक|(?:chest|seene|sine|chaati|छाती|सीन[ेा]|सीने).{0,40}(?:pain|pressure|tight|hurt|discomfort|heavy|दर्द|दबाव|भारी|dard|jalan)|(?:pain|pressure|tightness|discomfort|dard|दर्द|दबाव).{0,35}(?:chest|seene|sine|chaati|छाती|सीन[ेा])/i;
const urgent = /can't breathe|cannot breathe|struggling to breathe|not breathing|stopped breathing|unconscious|बेहोश|behosh|सां[सँ].{0,15}(?:नहीं|रुक)|severe bleeding|बहुत खून|suicid|kill myself|आत्महत्या/i;
const burn = /\bburn(?:ed|t|s)?\b|\bscald|\bjal\s*(?:g[ay]|rah)|\bjala|jal\s+gayi|जल\s*ग[यई]|जलन|जला|झुलस|खौलत/i;
const acne = /\bacne\b|\bpimple|मुंहास|मुहाँस|मुँहास|पिंपल|पिम्पल/i;
const hair = /\bhair\s*(?:fall|loss|thinning|is falling)|\blosing.{0,20}hair|baal.{0,20}(?:gir|jhad|zad)|बाल.{0,20}(?:झड़|गिर|झर)/i;
export function classify(text, pending = '') {
  const combined = pending ? pending + ' ' + text : text;
  if (co.test(text)) return 'co';
  if (chest.test(text) || (sweat.test(combined) && upper.test(combined))) return 'heart';
  if (urgent.test(text)) return 'urgent';
  if (burn.test(text)) return 'burn';
  if (acne.test(text)) return 'acne';
  if (hair.test(text)) return 'hair';
  return sweat.test(text) || upper.test(text) ? 'clarify-heart' : 'clarify';
}
export function isWorse(text) {
  return /wors|more pain|not better|badhta|zyada|बढ़|बढ़|पहले से ज्यादा|खराब/i.test(text);
}

export function isDialCommand(text) {
  const command = text.trim().replace(/[.!।]+$/u, '').trim();
  return /^(?:(?:please )?(?:call|dial) (?:112|one one two|emergency)(?: now| please)?|(?:112|११२) (?:pe|par|पर) (?:call|कॉल)(?: karo| करें| करो)?|एक एक दो पर कॉल(?: करें| करो)?|इमरजेंसी कॉल(?: करें| करो)?)$/iu.test(command);
}
