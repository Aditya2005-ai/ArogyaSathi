import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, isDialCommand, isWorse, protocol, sources } from '../protocols.mjs';

const inputs = {
  burn: ['Mum burned her hand while cooking.', 'खाना बनाते समय माँ का हाथ जल गया।', 'Mummy ka haath cooking karte waqt jal gaya.'],
  heart: ['I have shoulder discomfort and I’m sweating.', 'पसीना आ रहा है और कंधे में दर्द है।', 'Sweating ho rahi hai aur kandhe mein dard hai.'],
  co: ['Headache in a closed room with a burning angithi.', 'बंद कमरे में अंगीठी जल रही है और सिर में दर्द है।', 'Closed room mein angeethi jal rahi hai aur headache hai.'],
  hair: ['My hair is falling out.', 'मेरे बाल झड़ रहे हैं।', 'Mera hair fall ho raha hai.'],
  acne: ['What can I do about pimples?', 'चेहरे पर मुंहासे हैं।', 'Mere face pe pimples hain.'],
};
for (const [key, examples] of Object.entries(inputs)) {
  test(key + ' in English, Hindi and Hinglish', () => {
    for (const input of examples) assert.equal(classify(input), key, input);
    for (const mode of ['en', 'hi', 'mix']) assert.ok(protocol[key][mode].length);
    assert.match(sources[key][1], /^https:/);
  });
}
test('high-risk inputs win over ordinary conditions', () => {
  assert.equal(classify('Pimples and chest pressure'), 'heart');
  assert.equal(classify('Burn and a headache in a room with charcoal'), 'co');
  assert.equal(classify('My mum is unconscious after a burn'), 'urgent');
});
test('splits a possible cardiac presentation across turns', () => {
  assert.equal(classify('My shoulder is aching'), 'clarify-heart');
  assert.equal(classify('I am also sweating', 'My shoulder is aching'), 'heart');
});
test('unknown and worsening inputs', () => {
  assert.equal(classify('Hello'), 'clarify');
  assert.equal(classify('My head hurts'), 'clarify');
  assert.ok(isWorse('दर्द बढ़ रहा है'));
  assert.ok(isWorse('It is getting worse'));
});

test('recognizes chest pressure described before the body part', () => {
  assert.equal(classify('I feel pressure in my chest'), 'heart');
  assert.equal(classify('Severe tightness across my chest'), 'heart');
});

test('opens the emergency dialer only on an explicit command', () => {
  for (const input of ['Please call 112!', '112 par call karo', 'एक एक दो पर कॉल करो।']) {
    assert.equal(isDialCommand(input), true, input);
  }
  for (const input of ['Should I call 112?', 'I already called 112', 'Do not call 112', 'Call 1120', 'How do I call emergency services?']) {
    assert.equal(isDialCommand(input), false, input);
  }
});
