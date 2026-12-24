# IlmRaah
**Education Beyond Connectivity** · [Open the live app](https://masamqureshi.github.io/illmRaah/)

## Quaid's principle
Quaid-e-Azam’s emphasis on education for every child guided our design. Siblings share downloaded lessons while each keeps a separate learning record. A nickname is enough to start.

## The problem
A child who shares a family phone may get a turn after mobile data runs out. Online lessons then become inaccessible.

## Our solution
A family can save six Grade 5 subjects while connected. Learners can then read, practise and switch quiz languages offline. Progress stays in that browser and is lost if site data is cleared.

## Who benefits
Grade 5 learners who share devices, have intermittent connectivity or prefer Urdu or Punjabi.

## How to test it
1. Use the live link or install Node.js 24, enter the app folder and run `npm ci`, `npm test`, `npm run build` and `npm run preview`. Open the printed localhost URL.
2. Choose a nickname and avatar. No login is required.
3. Under Learning, select Download All. Wait for confirmation, disconnect and refresh in the same browser.
4. Open the first Science quiz. Switch languages and check the answer choices. Bookmark a lesson and switch profiles in Settings to check separate records.

## Credits
Built with React, TypeScript and Vite. Lucide supplies icons. Fontsource supplies Fraunces, Manrope and Noto Sans Arabic. Tests use Node.js and Playwright. OpenAI ChatGPT and Codex assisted with development and content.
