# Retrospektiv: sprint 4

> **Ifylld i efterhand (2026-12-03).** Underlaget är PR:er, issues och commits på GitHub och teamets egna anteckningar. Det som inte går att se där står som *(fyll i)*.

**Datum:** måndag 2026-11-23 (Teams), direkt efter reviewn
**Deltagare:** *(fyll i)*
**Leds av:** Ermias Demessie (Scrum Master)

Underlaget var avsnittet "Till retron" i [veckoplan.md](veckoplan.md).

## Förra retrons åtgärder

| Åtgärd | Blev den av? | Hjälpte den? |
|---|---|---|
| Fler kort som inte beror på varandra | Ja: #16, #17, #19 byggdes samtidigt som #11/#12 | Ja, fem stories klara |
| Små PR:er och granskning varje dag | Ja, 11 PR:er mergades, de flesta inom ett dygn | Ja |

## Vad gick bra?

- Fem stories klara och alla tre rollerna har en egen startsida.
- Många små PR:er som gick att granska snabbt.

## Vad gick mindre bra?

- Några backendtester berodde på vad som fanns i databasen. De var gröna i CI men föll lokalt med testdatan (löst i #69).
- #18 och #19 byggde samma sak (`GET /api/tickets/assigned` och en lista för teknikern). #73 fick göras om delvis.
- PR-titlar som "add feature" och DoD som inte kryssades i.
- #13 står still: #64 kompilerar inte och har inte uppdaterats sedan 2026-11-16.

## Åtgärder till nästa sprint

| Åtgärd | Ansvarig |
|---|---|
| Säg på standupen vilka filer och endpoints du ska ändra. Beroenden skrivs in i issuen på planning | Alla, PO på planning |
| Backendtester skapar sin egen data | Alla |
| Beskrivande PR-titlar på engelska och ifylld DoD | Alla, granskaren påminner |

## Ändringar i Definition of Done eller gruppkontrakt

- Gruppkontraktet: möten hålls i Microsoft Teams och vi skickar sms när någon inte kommer åt datorn ([beslut #10](../../beslutslogg.md), PR #72). Slack-prenumerationen har gått ut och gratisversionen har inga gruppsamtal.
