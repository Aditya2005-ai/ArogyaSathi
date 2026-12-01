import { classify, isDialCommand, isWorse, protocol, sources } from './protocols.mjs';

const $ = id => document.getElementById(id);
const lang = () => $('lang').value;
const locale = { en: 'en-IN', hi: 'hi-IN', mix: 'hi-IN' };
const tr = (en, hi, mix, mode = lang()) => ({ en, hi, mix })[mode];
const defaults = () => ({ patients: ['Me', 'Mum', 'Dad'], history: [] });
const storageKey = 'aarogyasaathi-family-v1';
let family = defaults();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved?.patients) && saved.patients.length && Array.isArray(saved.history)) family = saved;
} catch { /* Storage can be disabled in private windows. */ }
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;
let active = false;
let recognition;
let restart;
let speechVersion = 0;
let stopAudio;
let lastVoice;
let cloudVoice = false;
let pendingHeart = '';
let burnAllowed = false;
let coolingEnd = 0;
let coolingInterval;
let followJob;
let followReply;
let currentConcern;
let emergencyActive = false;
let turn = 0;

function storeFamily() {
  try { localStorage.setItem(storageKey, JSON.stringify(family)); }
  catch { document.querySelector('.privacy span').textContent = 'Available in this tab only'; }
}
function renderFamily(selected = $('patient').value) {
  $('patient').replaceChildren(...family.patients.map(name => new Option(name, name)));
  if (family.patients.includes(selected)) $('patient').value = selected;
  const entries = family.history.filter(entry => entry.patient === $('patient').value);
  $('history').replaceChildren(...entries.map(entry => {
    const li = document.createElement('li');
    li.textContent = entry.title;
    const date = document.createElement('small');
    date.textContent = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(entry.time);
    li.append(date);
    return li;
  }));
  if (!entries.length) {
    const item = document.createElement('li');
    item.textContent = 'No recorded guidance yet.';
    item.className = 'support';
    $('history').append(item);
  }
}
function showMessage(title, parts, { key, user = false, emergency = false } = {}) {
  $('messages').querySelector('.empty')?.remove();
  const message = document.createElement('article');
  message.className = 'message' + (user ? ' user' : '') + (emergency ? ' danger' : '');
  if (title) {
    const heading = document.createElement('strong');
    heading.textContent = title;
    message.append(heading);
  }
  for (const [tone, text] of parts) {
    const p = document.createElement('p');
    p.className = tone;
    p.textContent = text;
    message.append(p);
  }
  if (sources[key]) {
    const [name, url] = sources[key];
    const source = document.createElement('a');
    source.className = 'source';
    source.href = url;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.textContent = name;
    message.append(source);
  }
  $('messages').append(message);
  while ($('messages').children.length > 60) $('messages').firstElementChild.remove();
  $('messages').scrollTop = $('messages').scrollHeight;
}
function status(title, detail) {
  $('voice-title').textContent = title;
  $('status').textContent = detail;
  $('mic').setAttribute('aria-pressed', String(active));
  $('mic').setAttribute('aria-label', active ? 'Pause voice conversation' : 'Start voice conversation');
}
function voiceError(message) {
  $('voiceError').textContent = message;
  $('voiceError').hidden = !message;
}
function abortRecognition() {
  clearTimeout(restart);
  if (!recognition) return;
  const old = recognition;
  recognition = undefined;
  old.abort();
}
function stopSpeech() {
  speechVersion++;
  stopAudio?.();
  stopAudio = undefined;
  synth?.cancel();
}
const prosody = {
  urgent: [1.03, 0.98], firm: [0.89, 0.87], calm: [0.88, 1],
  friendly: [1, 1.07], warm: [0.9, 1.03],
};
function browserSpeak(text, tone, mode) {
  if (!synth || !window.SpeechSynthesisUtterance) return Promise.resolve(false);
  return new Promise(resolve => {
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices();
    const desired = locale[mode];
    const voice = voices.find(item => item.lang.toLowerCase() === desired.toLowerCase())
      || voices.find(item => item.lang.toLowerCase().startsWith(desired.slice(0, 2)));
    utterance.lang = voice?.lang || desired;
    if (voice) utterance.voice = voice;
    [utterance.rate, utterance.pitch] = prosody[tone] || prosody.calm;
    const settle = success => {
      clearTimeout(timeout);
      stopAudio = undefined;
      resolve(success);
    };
    const timeout = setTimeout(() => { settle(false); synth.cancel(); }, 15000);
    utterance.onend = () => settle(true);
    utterance.onerror = () => settle(false);
    stopAudio = () => {
      utterance.onend = null;
      utterance.onerror = null;
      settle(false);
    };
    synth.speak(utterance);
  });
}
async function expressiveSpeak(text, tone, mode, version) {
  const response = await fetch('./api/voice', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, tone, mode }), signal: AbortSignal.timeout(4500),
  });
  if (!response.ok) throw Error('Voice unavailable');
  const blob = await response.blob();
  if (version !== speechVersion) return;
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  await new Promise((resolve, reject) => {
    const done = error => {
      clearTimeout(timeout);
      audio.pause();
      audio.removeAttribute('src');
      URL.revokeObjectURL(url);
      stopAudio = undefined;
      if (error) reject(error);
      else resolve();
    };
    const timeout = setTimeout(() => done(Error('Playback timed out')), 20000);
    stopAudio = () => done();
    audio.onended = () => done();
    audio.onerror = () => done(Error('Playback failed'));
    audio.play().catch(done);
  });
}
async function speak(parts, mode, { emergency = false, local = false } = {}) {
  abortRecognition();
  stopSpeech();
  const version = speechVersion;
  status('Speaking', active ? 'Listen to the response, or pause voice mode.' : 'Follow along in Conversation.');
  for (const [tone, text] of parts) {
    if (version !== speechVersion) return;
    // Local emergency audio starts immediately. Personal reminders stay on the device.
    if (cloudVoice && !emergency && !local) {
      try { await expressiveSpeak(text, tone, mode, version); continue; }
      catch { $('voiceMode').textContent = 'Browser voice · provider unavailable'; }
    }
    if (version !== speechVersion) return;
    if (!(await browserSpeak(text, tone, mode)) && version === speechVersion) {
      voiceError('Voice playback was unavailable. The complete response is in Conversation.');
    }
  }
  if (version !== speechVersion) return;
  if (active && !emergency) startRecognition();
  else if (emergency) status('Emergency guidance', 'Use the SOS button to open your phone dialer.');
  else status('Tap to speak', 'One tap starts voice mode. Tap again to pause.');
}
function respond(title, parts, options = {}) {
  showMessage(title, parts, options);
  lastVoice = { parts, mode: options.mode || lang(), options };
  $('repeat').disabled = false;
  void speak(parts, lastVoice.mode, options);
}
function startRecognition() {
  if (!active || recognition) return;
  const engine = new Recognition();
  recognition = engine;
  engine.lang = locale[lang()];
  engine.interimResults = true;
  engine.maxAlternatives = 3;
  engine.onstart = () => {
    if (recognition === engine) status('Listening…', 'Speak at your normal pace. Tap to pause.');
  };
  engine.onerror = event => {
    if (recognition !== engine) return;
    const message = {
      'not-allowed': 'Microphone access is blocked. Enable it in site settings or type below.',
      'service-not-allowed': 'This browser blocks its speech service. Try Chrome or type below.',
      'audio-capture': 'No microphone was found. Connect one or type below.',
      network: 'Speech recognition could not reach the browser service. Try again or type below.',
      'no-speech': 'I didn’t hear clear speech. Try again somewhere quieter or type below.',
    }[event.error];
    if (!message && event.error === 'aborted') return;
    active = false;
    voiceError(message || 'Voice recognition failed. Tap to retry or type below.');
    status('Tap to retry', 'You can also type your concern.');
  };
  engine.onend = () => {
    if (recognition !== engine) return;
    recognition = undefined;
    if (active) restart = setTimeout(startRecognition, 250);
  };
  engine.onresult = event => {
    if (recognition !== engine) return;
    const result = event.results[event.resultIndex];
    const text = result[0].transcript.trim();
    $('transcript').textContent = text;
    if (!result.isFinal || !text) return;
    const alternate = Array.from(result).slice(1).find(item =>
      item.confidence >= 0.45 && protocol[classify(item.transcript, pendingHeart)]?.emergency);
    const primary = classify(text, pendingHeart);
    const match = !protocol[primary]?.emergency && alternate ? alternate.transcript.trim() : text;
    run(match, { lowConfidence: result[0].confidence > 0 && result[0].confidence < 0.52 });
  };
  try { engine.start(); }
  catch {
    recognition = undefined;
    active = false;
    voiceError('The microphone could not start. Tap to retry or type below.');
    status('Tap to retry', 'You can also type your concern.');
  }
}
function toggleMic() {
  voiceError('');
  if (active) {
    turn++;
    active = false;
    abortRecognition();
    stopSpeech();
    status('Tap to speak', 'Voice mode paused.');
    return;
  }
  if (!Recognition) {
    voiceError('Live speech recognition is unavailable here. Try Chrome over HTTPS or use the text box.');
    return;
  }
  stopSpeech();
  active = true;
  status('Starting microphone…', 'Allow microphone access if prompted.');
  startRecognition();
}
function say(title, en, hi, mix, tone = 'calm', options = {}) {
  respond(title, [[tone, tr(en, hi, mix, options.mode)]], options);
}
function tickCooling() {
  const left = Math.max(0, Math.ceil((coolingEnd - Date.now()) / 1000));
  $('timer').textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Cooling complete';
  if (left) return;
  clearInterval(coolingInterval);
  coolingEnd = 0;
  $('cool').disabled = !burnAllowed;
  $('stopTimer').hidden = true;
  if (emergencyActive) return;
  say('Cooling complete', 'The cooling timer has finished. Seek medical advice for a hand burn.',
    'ठंडा करने का टाइमर पूरा हुआ। हाथ की चोट के लिए चिकित्सा सलाह लें।',
    'Cooling timer पूरा हुआ। Hand burn के लिए medical advice लें।');
}
function startCooling() {
  if (!burnAllowed || emergencyActive) return;
  if (coolingEnd) {
    say('Cooling timer', 'The cooling timer is already running.', 'टाइमर चल रहा है।', 'Cooling timer पहले से चल रहा है।');
    return;
  }
  coolingEnd = Date.now() + 20 * 60 * 1000;
  $('cool').disabled = true;
  $('stopTimer').hidden = false;
  tickCooling();
  coolingInterval = setInterval(tickCooling, 250);
  say('Cooling timer started', 'The 20-minute cooling timer has started. Keep the burn under cool running water.',
    'बीस मिनट का टाइमर शुरू है। जले हिस्से को ठंडे बहते पानी के नीचे रखें।',
    'बीस मिनट का cooling timer शुरू है। Burn को cool running water के नीचे रखें।');
}
function stopCooling(announce = true) {
  if (!coolingEnd) return;
  clearInterval(coolingInterval);
  coolingEnd = 0;
  $('timer').textContent = 'Stopped';
  $('cool').disabled = !burnAllowed;
  $('stopTimer').hidden = true;
  $('cooling').hidden = !burnAllowed;
  if (announce) say('Cooling timer stopped', 'The timer is stopped.', 'टाइमर रुक गया।', 'Cooling timer रुक गया।');
}
function cancelFollow() {
  clearTimeout(followJob?.handle);
  followJob = undefined;
  followReply = undefined;
}
function deliverFollow() {
  const item = followJob;
  followJob = undefined;
  if (!item || emergencyActive) return;
  followReply = item;
  const name = item.patient === 'Me' ? '' : item.patient + ', ';
  const [en, hi, mix] = protocol[item.key].follow;
  const prompt = tr(
    `${name}how are you feeling about ${en} today? Has it improved, and was the guidance helpful?`,
    `${name}अब ${hi} कैसी है? क्या कुछ सुधार हुआ और क्या सलाह मददगार रही?`,
    `${name}अब ${mix} कैसा है? कोई improvement हुई, और क्या guidance helpful रही?`, item.mode);
  $('follow').textContent = prompt;
  respond(item.demo ? 'Demo recovery check-in' : 'Recovery check-in', [['warm', prompt]], { local: true, mode: item.mode });
}
function schedule(demo) {
  if (emergencyActive) return;
  if (!currentConcern) {
    say('Recovery check-in', 'Start with a supported everyday care or burn concern before scheduling a check-in.',
      'पहले जलने या रोज़मर्रा की देखभाल की समस्या बताएं।', 'पहले burn या everyday care का concern बताइए।');
    return;
  }
  cancelFollow();
  const { patient, key, mode } = currentConcern;
  followJob = { patient, key, mode, demo, handle: setTimeout(deliverFollow, demo ? 25000 : 86400000) };
  $('follow').textContent = `${demo ? 'Demo reminder in 25 seconds' : 'Reminder tomorrow'} · ${patient} · ${protocol[key].title}`;
  say('Check-in scheduled', demo ? 'The demo check-in will arrive in 25 seconds.' : 'I’ll check in tomorrow while this tab stays open.',
    demo ? 'डेमो चेक-इन पच्चीस सेकंड में आएगा।' : 'यह टैब खुला रखें। मैं कल हाल पूछूंगी।',
    demo ? 'Demo check-in पच्चीस seconds में आएगा।' : 'Tab खुला रखें। मैं कल check-in करूंगी।', 'warm', { local: true });
}
function run(raw, { lowConfidence = false } = {}) {
  const text = raw.trim().slice(0, 600);
  if (!text) return;
  const currentTurn = ++turn;
  voiceError('');
  $('transcript').textContent = text;
  showMessage('', [['', text]], { user: true });
  const key = classify(text, pendingHeart);
  const item = protocol[key];
  if (item?.emergency) {
    emergencyActive = true;
    active = false;
    pendingHeart = '';
    currentConcern = undefined;
    burnAllowed = false;
    stopCooling(false);
    cancelFollow();
    $('follow').textContent = 'Emergency guidance active. Follow the dispatcher’s instructions.';
    $('cooling').hidden = true;
    $('emergencyActions').hidden = false;
    $('emergencyNotice').textContent = item[lang()][0][1];
    $('emergencyNotice').hidden = false;
    selectSpokenPatient(text);
    remember(item);
    respond(item.title, item[lang()], { emergency: true, key });
    return;
  }
  if (lowConfidence) {
    if (key === 'clarify-heart') pendingHeart = text;
    say('Please repeat', 'I didn’t catch that clearly. Please repeat who needs help and what happened. For severe symptoms, call 112.',
      'मैं साफ़ सुन नहीं पाई। किसे क्या परेशानी है, फिर से बताएं। गंभीर लक्षण हों तो एक एक दो पर कॉल करें।',
      'मुझे साफ़ सुनाई नहीं दिया। फिर बताइए किसे क्या हुआ। Severe symptoms में एक एक दो पर call करें।');
    return;
  }
  if (key === 'clarify-heart') {
    pendingHeart = text;
    say('A quick safety question', 'Is there also sweating, shoulder or chest discomfort, or trouble breathing? If symptoms are severe, call 112 now.',
      'क्या साथ में पसीना, कंधे या सीने में तकलीफ, या सांस लेने में दिक्कत भी है? गंभीर लक्षण हों तो अभी एक एक दो पर कॉल करें।',
      'क्या साथ में sweating, shoulder या chest discomfort, या सांस की तकलीफ भी है? Severe symptoms हों तो अभी एक एक दो पर call करें।');
    return;
  }
  pendingHeart = '';
  if (/\b(?:start|set|begin).{0,22}timer|timer.{0,20}(?:start|chalu|shuru)|(?:टाइमर|टाईमर).{0,20}(?:चालू|शुरू)|शुरू.{0,20}टाइमर/i.test(text)) {
    if (burnAllowed) startCooling();
    else say('Cooling timer', 'Tell me about the burn first to use the cooling timer.', 'टाइमर के लिए पहले जलने की चोट बताएं।', 'Timer के लिए पहले burn के बारे में बताएं।');
    return;
  }
  if (/\b(?:stop|cancel).{0,22}timer|timer.{0,20}(?:stop|band)|(?:टाइमर|टाईमर).{0,20}(?:बंद|रोको)/i.test(text) && coolingEnd) return stopCooling();
  if (isDialCommand(text)) {
    emergencyActive = true;
    active = false;
    burnAllowed = false;
    currentConcern = undefined;
    stopCooling(false);
    cancelFollow();
    $('cooling').hidden = true;
    $('follow').textContent = 'Emergency assistance requested. Use the SOS button if the dialer does not open.';
    $('emergencyActions').hidden = false;
    $('emergencyActions').querySelector('a').click();
    return say('Emergency dialer', 'If your phone dialer opens, confirm the call. Otherwise dial 112 on a phone now.',
      'फोन का डायलर खुले तो कॉल की पुष्टि करें। वरना अभी फोन से एक एक दो डायल करें।',
      'Dialer खुले तो call confirm करें। वरना phone से अभी एक एक दो dial करें।', 'urgent', { emergency: true });
  }
  if (/replay|repeat(?: that| guidance)?|फिर से (?:बोलो|सुनाओ)|dobara (?:bolo|sunao)/i.test(text) && lastVoice) return void speak(lastVoice.parts, lastVoice.mode, lastVoice.options);
  if (/\bdemo\b.*(?:follow|check)|डेमो.*(?:चेक|फॉलो)|(?:follow|check).*\bdemo\b/i.test(text)) return schedule(true);
  if (/follow.?up|check.?in|फॉलो.?अप|हाल पूछ|चेक.?इन/i.test(text)) return schedule(false);
  if (followReply && (!item || isWorse(text))) {
    const recovery = followReply;
    followReply = undefined;
    const worse = isWorse(text);
    $('follow').textContent = worse ? 'Worsening symptoms reported · seek medical advice.' : 'Recovery response received.';
    say('Recovery response', worse ? 'I’m sorry it’s getting worse. Please contact a healthcare professional for an assessment.' : 'Thank you for checking in. If symptoms persist or get worse, contact a healthcare professional.',
      worse ? 'तकलीफ बढ़ रही है, यह सुनकर बुरा लगा। जांच के लिए स्वास्थ्यकर्मी से संपर्क करें।' : 'हाल बताने के लिए धन्यवाद। परेशानी बनी रहे या बढ़े तो डॉक्टर से संपर्क करें।',
      worse ? 'तकलीफ बढ़ रही है। Assessment के लिए healthcare professional से संपर्क करें।' : 'Update देने के लिए धन्यवाद। Symptoms बने रहें या बढ़ें तो doctor से संपर्क करें।', 'warm', { local: true, mode: recovery.mode });
    return;
  }
  selectSpokenPatient(text);
  if (item) {
    emergencyActive = false;
    $('emergencyActions').hidden = true;
    $('emergencyNotice').hidden = true;
    currentConcern = { patient: $('patient').value, key, mode: lang() };
    burnAllowed = key === 'burn';
    $('cooling').hidden = !burnAllowed && !coolingEnd;
    $('cool').disabled = !burnAllowed || Boolean(coolingEnd);
    if (burnAllowed && !coolingEnd) $('timer').textContent = '20:00';
    if (!followJob) $('follow').textContent = 'Schedule a check-in for ' + currentConcern.patient + '.';
    remember(item);
    respond(item.title, item[lang()], { key });
    return;
  }
  void clarify(text, currentTurn);
}
async function clarify(text, currentTurn) {
  if ($('useClarifier').checked && !emergencyActive) {
    abortRecognition();
    stopSpeech();
    status('Checking what you meant…', 'You can still type a new concern.');
    try {
      const response = await fetch('./api/clarify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(2000), body: JSON.stringify({ text }),
      });
      const { label } = response.ok ? await response.json() : {};
      if (currentTurn !== turn) return;
      if (label === 'hair') return say('Tell me a little more',
        'Are you asking about hair falling out, or something else? For severe or sudden symptoms, call 112.',
        'क्या बाल झड़ रहे हैं, या कोई और परेशानी है? गंभीर या अचानक लक्षण हों तो एक एक दो पर कॉल करें।',
        'क्या hair fall हो रहा है या कोई और concern है? Severe या sudden symptoms में एक एक दो पर call करें।', 'calm', { local: true });
      if (label === 'skin') return say('Tell me a little more',
        'Are you asking about pimples or another skin concern? For severe or sudden symptoms, call 112.',
        'क्या मुंहासे हैं या त्वचा की कोई और परेशानी है? गंभीर या अचानक लक्षण हों तो एक एक दो पर कॉल करें।',
        'क्या pimples हैं या कोई और skin concern है? Severe या sudden symptoms में एक एक दो पर call करें।', 'calm', { local: true });
    } catch { /* Use the built-in clarification. */ }
  }
  if (currentTurn !== turn) return;
  say('Tell me a little more',
    'I’m not sure I understood. Say what happened, the main symptom and when it started. For severe or sudden symptoms, call 112.',
    'मैं पूरी तरह समझ नहीं पाई। क्या हुआ, मुख्य लक्षण क्या है और कब शुरू हुआ? गंभीर या अचानक लक्षण हों तो एक एक दो पर कॉल करें।',
    'मैं पूरी तरह समझ नहीं पाई। बताइए क्या हुआ, main symptom क्या है और कब शुरू हुआ। Severe या sudden symptoms में एक एक दो पर call करें।');
}
function selectSpokenPatient(text) {
  const normalized = ' ' + text.toLowerCase().replace(/[^\p{L}\p{M}\s]/gu, ' ').replace(/\s+/g, ' ') + ' ';
  const patient = family.patients.find(name => name !== 'Me' && normalized.includes(' for ' + name.toLowerCase() + ' '))
    || (/\b(?:mum|mom|mummy|mommy|meri maa)\b|माँ|मां|मम्मी/i.test(text) ? 'Mum' : undefined)
    || (/\b(?:dad|father|papa)\b|पापा|पिताजी/i.test(text) ? 'Dad' : undefined);
  if (family.patients.includes(patient)) renderFamily(patient);
}
function remember(item) {
  family.history.unshift({ patient: $('patient').value, title: item.title, time: Date.now() });
  family.history = family.history.slice(0, 50);
  storeFamily();
  renderFamily();
}

$('mic').onclick = toggleMic;
$('ask').onsubmit = event => {
  event.preventDefault();
  const text = $('query').value;
  $('query').value = '';
  run(text);
};
$('lang').onchange = () => { if (active && recognition) { abortRecognition(); startRecognition(); } };
$('repeat').onclick = () => { if (lastVoice) void speak(lastVoice.parts, lastVoice.mode, lastVoice.options); };
$('cool').onclick = startCooling;
$('stopTimer').onclick = () => stopCooling();
$('check').onclick = () => schedule(true);
$('later').onclick = () => schedule(false);
$('patient').onchange = () => renderFamily();
$('addPatient').onclick = () => {
  $('newPatient').hidden = !$('newPatient').hidden;
  $('addPatient').setAttribute('aria-expanded', String(!$('newPatient').hidden));
  if (!$('newPatient').hidden) $('patientName').focus();
};
$('family').onsubmit = event => {
  event.preventDefault();
  const name = $('patientName').value.trim();
  if (!name) return;
  if (!family.patients.includes(name)) family.patients.push(name);
  storeFamily();
  renderFamily(name);
  $('patientName').value = '';
  $('newPatient').hidden = true;
  $('addPatient').setAttribute('aria-expanded', 'false');
};
$('clear').onclick = () => {
  if (!window.confirm('Clear this device’s family profiles, guidance history and current conversation?')) return;
  try { localStorage.removeItem(storageKey); } catch { /* Storage unavailable. */ }
  window.location.reload();
};
const examples = [
  ['Kitchen burn', 'Mum burned her hand while cooking.', 'खाना बनाते समय माँ का हाथ जल गया।', 'Mummy का हाथ cooking करते समय जल गया।'],
  ['Sweating & shoulder', 'I’m sweating and have shoulder discomfort.', 'पसीना आ रहा है और कंधे में दर्द है।', 'मुझे sweating हो रही है और shoulder में दर्द है।'],
  ['Angithi & headache', 'I have a headache in a closed room with a burning angithi.', 'बंद कमरे में अंगीठी जल रही है और सिर में दर्द है।', 'Closed room में अंगीठी जल रही है और headache है।'],
  ['Hair fall', 'I have been dealing with hair fall.', 'मेरे बाल झड़ रहे हैं।', 'मेरा hair fall हो रहा है।'],
  ['Pimples', 'What can I do about pimples?', 'चेहरे पर पिंपल हो रहे हैं।', 'मेरे face पर pimples हैं।'],
];
for (const [index, [label, en, hi, mix]] of examples.entries()) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.onclick = () => {
    if (index === 0) renderFamily('Mum');
    run(tr(en, hi, mix));
  };
  $('scenarios').append(button);
}
if (!Recognition) voiceError('Live speech recognition is unavailable here. Try Chrome over HTTPS or use the text box.');
renderFamily();
fetch('./api/status', { signal: AbortSignal.timeout(3500) }).then(response => {
  if (response.ok && response.headers.get('content-type')?.includes('application/json')) return response.json();
}).then(config => {
  $('aiConsent').hidden = config?.clarification !== true;
  cloudVoice = config?.voice === true;
  if (cloudVoice) $('voiceMode').textContent = 'Expressive AI voice enabled';
}).catch(() => {});
