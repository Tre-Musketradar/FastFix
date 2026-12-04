# Sprint review: sprint 5

> **Ifylld i efterhand (2026-12-03).** Underlaget är PR:er, issues och commits på GitHub och teamets egna anteckningar.

**Datum:** måndag 2026-11-30 (review med läraren)
**Deltagare:** Jose Muñoz, Martin Friis, Ermias Demessie

## Del 1: Förberedelse

### Sprintmål

> Alla Must-stories (MVP:n) är klara och mergade, plus några Should.

**Uppnåddes sprintmålet?** Delvis. Fem av sju Must-kort blev klara. #14 och #15 (skapa felanmälan och huvudnyckel) blev inte klara, så en hyresgäst kan ännu inte anmäla ett fel från appen.

### Blev klart

| Issue | Story | PR:er | Visas av |
|---|---|---|---|
| #18 | 9 Tilldela tekniker | #73 | Martin |
| #20 | 11 Ändra status | #77, #78 | Jose |
| #22 | 13 Stänga ärende | #79, #80 | Jose |
| #21 | 12 Se ärendets historik | #84 | Martin |
| #13 | 4 Lägga till hyresgäst | #83, #85 | Ermias |

Dessutom: rum som fritt textfält i ärenden (#76, förberedelse för #14).

### Blev inte klart

| Issue | Story | Varför inte klar | Vad händer med den? |
|---|---|---|---|
| #14 | 5 Skapa felanmälan | Ermias var utan dator i början av veckan och gjorde #13 först. PR #87 öppnades 2026-11-30 | Klar i leveransveckan (#100, #101) |
| #15 | 6 Ange huvudnyckel | Samma formulär som #14 | Klar tillsammans med #14 |

### Demoplan

Från `staging` med testdatan:

1. Förvaltaren lägger till en hyresgäst i en ledig lägenhet (#13). Hyresgästen loggar in och ser sin lägenhet.
2. Förvaltaren tilldelar ett nytt ärende till teknikern Ali (#18).
3. Ali ändrar status till Pågår och sedan Åtgärdad (#20).
4. Förvaltaren stänger ärendet (#22).
5. Hyresgästen ser ärendet som Stängt, och historiken visar varje statusbyte med tid och vem (#21).

### Frågor till läraren

- Inga antecknade.

## Del 2: Efter reviewn

### Feedback

- Läraren följde upp hur appen gick: vi visade vad som var klart och vad som pågick och fick feedback på det. Inga särskilda ändringar kom från mötet.

### Ändringar i backloggen

- Leveransveckan: först #14/#15, sedan Should-korten #23–#26 och T2 (#28).
- T2 Deploy (#28): bara instruktioner i README (Render + Neon), ingen riktig driftsättning (PO-beslut 2026-12-01).
- Två nya stories som Should 2026-12-02: #93 Visa hyresgästens profil och #95 Hantera och visa alla hyresgäster (story 22 och 23 i [user-stories.md](../../user-stories.md)).
