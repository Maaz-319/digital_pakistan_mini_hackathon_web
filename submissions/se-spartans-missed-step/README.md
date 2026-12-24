# Missed Step

**SE SPARTANS** — H.M.AHMAD RAZA and KHAWAR SHAHZAD  
Problem 4 — Education for every child

## Quaid's principle
Quaid-e-Azam regarded education as vital to the nation's future. A pupil working without a teacher gets another way to understand a mistake before trying a new problem independently.

## The problem
A child who missed a fractions lesson may count two of four pieces and assume they make half, even when one share is much smaller. A shared phone and unreliable internet make it hard to get help at home.

## Our solution
Pupils divide a roti and compare the area they shaded with a half-circle. We add sector angles exactly. Even different-sized pieces can total half. The lesson offers practice with amounts or counting, asks for input when the result is ambiguous, then checks understanding on a rectangular strip.

## Who benefits
Primary school pupils in rural Pakistan who need a short catch-up lesson in Urdu, English or Punjabi, and teachers or families sharing one phone at home.

## How to test it
From this submission's **app** directory run `python -m http.server 8000 --bind 127.0.0.1` and open http://localhost:8000/ in a modern browser. No accounts or build step. Use localhost or HTTPS for offline support. Opening a file directly will not work.

1. Start and select a piece. Switch to Urdu and back. The selection stays.
2. Choose four unequal pieces. Select the first two sectors in clockwise order from the top.
3. Check the answer. The combined 140° falls short of 180°. On a fresh run try the first and last sectors together. Their 60° and 120° make half.
4. Practise sharing equally. On a separate run pick just one of four equal pieces for counting practice with six pieces.
5. Shade half the strip unaided. Try an incorrect submission to see practice and a different strip. The summary retains the first result.
6. Wait for offline readiness. Disconnect the network during an attempt, refresh, continue the saved lesson and finish offline.

7. **Learning hub** offers six short topics in maths, English and science. Miss a quiz, return to the hub and follow Revise. Try the separate Matric and FSc physics questions. These are original examples based on [BISE Lahore SSC](https://biselahore.com/model-papers/ssc) and [HSSC](https://biselahore.com/model-papers/hssc) model-paper topics. Only the source links need internet.
8. **Teacher portal** runs on one shared device. Assign a question to a nickname, switch to Pupil, submit, mark and inspect Progress. Records are visible to all users of that browser. No private information.
9. **Study planner** saves an exam date and daily subject goals. **Career guide** suggests possible routes by interest. Verify admissions with the institution.
10. Switch between English, Urdu and Punjabi (Shahmukhi). Try Play together to make a puzzle for another learner. On a roti result replay the pieces, then review My steps at completion.

## Credits
Original local SVG artwork and plain HTML, CSS and JavaScript modules. OpenAI Codex assisted development and testing. No runtime AI, remote services or third-party assets. The service worker caches the lesson after first download. Local storage holds the current learner’s scores, study goals and class records. Reset between pupils. Clearing site data removes progress and offline access. A successful attempt shows performance on this activity only.

