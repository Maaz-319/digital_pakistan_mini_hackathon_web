# CultureBridge

## Quaid's principle
Unity. Because of it, students can only apply to universities outside their home province, and the server enforces this. Friends can apply to the same host, and students share their own culture while learning about the host city.

## The problem
University students who want to study in another province rarely have a clear, structured way to find an exchange, apply and follow its progress. Many know other regions only from a distance.

## Our solution
CultureBridge matches students with semester exchange programs in other provinces. The host university accepts, the home university gives final approval, the student uploads an NOC and the host confirms it. It works in English and Urdu.

## Who benefits
Students, their home and host universities, and the communities they connect.

## How to test it
Needs Node.js 24. From the app folder:

    npm install
    npm start

Open http://localhost:3000 and sign in. Demo password: password123
- Student: student@pu.edu.pk
- Host focal person: focal@ned.edu.pk
- Home focal person: focal@pu.edu.pk

1. Student: apply to NED.
2. NED focal person: accept.
3. PU focal person: approve.
4. Student: upload the DEMO sample NOC.
5. NED focal person: confirm the NOC.

To test sign-up, use an email such as judge1@pu.edu.pk. Use dummy documents only. Focal accounts are pre-seeded, so they cannot be self-registered.

## Credits
Built with Node.js, Express and SQLite. Visual style inspired by the portfolio at herasymenkox.com. Demo data and placeholder images are samples. No quotes are used.