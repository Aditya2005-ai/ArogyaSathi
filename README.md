# AarogyaSaathi AI

## Overview

A voice-first family health companion prototype for Indian households. Use it with fictional cases. This hackathon demo provides general information and has had no clinical validation. It cannot diagnose, prescribe, or replace a clinician or emergency dispatcher.

## Features

- Voice input and spoken guidance in Hindi, English, and Hinglish, with a live transcript and typed fallback.
- Scripted emergency guidance, an India 112 SOS dialer link, and a 20-minute burn cooling timer.
- On-device family guidance history and an opt-in 25-second recovery check-in demo.
- Optional server-side expressive speech and subject clarification.

## Run the zero-key demo

Requires Node.js 20 or newer and a recent browser. No npm dependencies, database, or API credentials are required.

```sh
npm start
npm test
```

Open [http://localhost:3000](http://localhost:3000). For a different port, set `PORT` before starting. Use HTTPS for a remote microphone session. Set the voice language, tap the microphone once, grant permission, and talk. Voice mode resumes after replies and pauses after emergency instructions, a recognition error, or a second tap. The text box and scenario buttons work without microphone permission.

For static hosting such as GitHub Pages, publish the four frontend files (`index.html`, `style.css`, `app.mjs`, and `protocols.mjs`) in the same directory. Relative paths support hosting under a repository subpath. The optional API features require the Node server. Opening the HTML directly with a file URL will block ES modules in some browsers.

## Five demo flows

| Flow | Example to speak | Expected result |
| --- | --- | --- |
| Kitchen burn | “Mum burned her hand while cooking.” or “मम्मी का हाथ cooking करते समय जल गया।” | Cool under running water. Firm warning against ice and toothpaste. Say “start cooling timer” or “टाइमर शुरू करो” to start the 20-minute countdown. |
| Possible cardiac emergency | “I’m sweating and have shoulder discomfort.” | Emergency banner and immediate directions to call India’s 112. An isolated shoulder symptom or sweating prompts a safety question. |
| Possible carbon monoxide exposure | “बंद कमरे में अंगीठी जल रही है और सिर में दर्द है।” | Get everyone into fresh air immediately, call 112 from outside, and wait for responders to clear re-entry. |
| Everyday care | “My hair is falling out.” or “मेरे face पर pimples हैं।” | Gentle self-care steps and when to seek a dermatologist. |
| Recovery | Select Mum or use the Kitchen burn shortcut, then say “demo follow-up” or press **Demo · 25 sec**. | A named check-in for the recorded concern asks how the person is feeling and whether the guidance helped. Reply by voice or text. |

Say “stop timer”, “repeat that”, “schedule follow-up”, or explicitly ask to “call 112”; the last command attempts to open the dialer. The SOS button is the most reliable way to open it where the device supports telephone links. Do not place a real emergency call during demo testing.

## Architecture and stack

The frontend uses HTML, CSS, and native JavaScript modules with the Web Speech API and local storage. A dependency-free Node.js HTTP server serves the app and optional provider endpoints. Tests use Node’s built-in test runner.

- **Browser UI** (`index.html`, `style.css`, `app.mjs`). The responsive interface shows interim transcripts, a conversation log, emergency actions, timers, family history, and recovery cards. The browser Web Speech API handles recognition and synthesis. It uses Indian English for English and Hindi recognition for Hindi and Hinglish. Hinglish uses mixed Hindi-English replies and accepts both romanized and Devanagari input. Accuracy varies by platform, language switching, accent, and noise. Low-confidence inputs request clarification, with detected emergencies handled first.
- **Medical rules** (`protocols.mjs`). Matching is local and deterministic. Emergency responses use fixed action-first guidance and remain independent of provider availability. Cardiac clues can be linked over two adjacent turns. Routine suggestions use conservative basic care and when to seek a professional.
- **Voice delivery**. Emergency lines begin immediately with browser speech where available. Firm, urgent, calm, friendly, and warm delivery map to rate and pitch in browser mode. That is approximate prosody, and English/Hindi voices depend on browser and OS support. Optional OpenAI text-to-speech uses delivery instructions for greater expressiveness. Personalized follow-ups use browser speech to keep names out of the app's optional TTS request.
- **Local state**. Storage holds up to 50 guidance categories and timestamps, plus family nicknames. It does not store raw conversations or microphone audio. **Clear data** removes profiles and history from this browser. Reminders and cooling timers only run in the open tab. The next-day follow-up and demo reminder are opt-in. Browser background throttling or sleep may delay delivery.

## Optional provider setup

Copy the sample configuration to an ignored local file. In `.env`, enter your server-side key and set either optional feature flag to `1`. Node.js 20.6 or newer supports the `--env-file` option.

```sh
cp .env.example .env
node --env-file=.env server.mjs
```

You can also set the variables in your hosting environment and run `npm start`. The [configuration template](.env.example) contains no credentials. Keep real keys out of frontend code and Git history.

- `GET /api/status` reports availability flags. The voice endpoint sends scripted lines and a requested delivery style to OpenAI and returns audio. Audio failures and blocked playback fall back to browser synthesis or visible text. The UI labels the optional voice as AI-generated.
- `POST /api/clarify` sends an unclear text turn only after the user enables the session checkbox. The model selects one of three allowed subject labels. The browser uses that label to choose a predefined clarification question. Model output never becomes medical instructions. The app uses plain scripted clarification after provider errors or short timeouts.
- The server has a small per-address API limit, request size limits, allowlisted static assets, and no request transcript logging. Keep paid provider endpoints restricted to a trusted demo environment and configure usage limits. Browser speech recognition and some installed speech voices may use network providers even in zero-key mode. Google Fonts are optional for visual styling.

## Testing

Run `npm test` for multilingual matching, emergency priority, dialer command guards, the real zero-key HTTP startup path, and optional provider contract tests with mocked responses. For a manual demo, use the five flows above in a current Chrome browser, try one typed turn and one spoken turn, and check that the SOS control opens the device dialer without confirming a call.

## Limitations and privacy

Validate live microphone recognition and voice delivery on the presentation device. Speech recognition and emotional delivery vary with installed voices, network, and permissions. The prototype cannot catch all emergency presentations, track a patient, place calls on their behalf, or send reminders when closed. A visible SOS button remains available. Family history is unencrypted browser storage intended for dummy data on a trusted device.

The fixed guidance references [British Red Cross burn first aid](https://www.redcross.org.uk/first-aid/learn-first-aid/burns), [NHS burn and scald guidance](https://www.nhs.uk/conditions/burns-and-scalds/), [American Heart Association warning signs](https://www.heart.org/en/about-us/heart-attack-and-stroke-symptoms), [St John Ambulance carbon monoxide first aid](https://www.sja.org.uk/first-aid-advice/carbon-monoxide-poisoning/), [U.S. Consumer Product Safety Commission CO guidance](https://www.cpsc.gov/safety-education/safety-guides/carbon-monoxide/carbon-monoxide-fact-sheet), and American Academy of Dermatology guidance on [hair care](https://www.aad.org/public/everyday-care/hair-scalp-care/hair/habits-that-damage-hair) and [acne](https://www.aad.org/public/diseases/acne/skin-care/tips). India’s emergency number is documented by the [Emergency Response Support System](https://www.mha.gov.in/emergency-response-support-system-erss). These sources support the guidance and do not constitute clinical approval of the app.
