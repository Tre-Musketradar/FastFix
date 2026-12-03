# Retrospektiv: sprint 2

<!--
  INSTRUKTION
  Direkt efter reviewn, ungefär 15–20 minuter. Scrum Master leder.
  1. Följ upp förra retrons åtgärder: blev de av? Hjälpte de?
  2. Alla skriver tyst i 3 minuter: vad gick bra, vad gick mindre bra. Sedan går ni igenom det tillsammans.
  3. Välj högst 2–3 åtgärder. Varje åtgärd ska vara konkret och ha en ansvarig.
  4. Behöver Definition of Done eller gruppkontraktet ändras?
  Retron handlar om HUR ni har jobbat, inte om vad ni byggt. Det tas på reviewn.
  Skriv ärligt. Det här är bra underlag för er individuella reflektion.
-->

> **Ifylld i efterhand (2026-12-03).** Underlaget är PR:er, issues och commits på GitHub och teamets egna anteckningar. Det som inte går att se där står som *(fyll i)*.

**Datum:** måndag 2026-11-09, direkt efter reviewn
**Deltagare:** *(fyll i)*
**Leds av:** Ermias Demessie (Scrum Master)

## Förra retrons åtgärder

| Åtgärd | Blev den av? | Hjälpte den? |
|---|---|---|
| Granskning först, varje dag efter standupen | Ja på måndagen: alla tio story 1-PR:er granskades och mergades samma dag | Ja, story 1 blev klar. Resten av veckan fanns inget att granska |
| PR:en öppnas så fort ett litet steg är klart | Nej. #11 och #13 fick ingen PR under sprinten | – |
| Planeringen fylls i och mergas på måndagen, fältet Sprint sätts | Delvis. `planning.md` förbereddes, men sprintmål och kapacitet fylldes inte i och fältet Sprint sattes inte på korten | – |

## Vad gick bra?

- Granskningen av story 1 gick snabbt när vi satte av tid för den: tio PR:er på en dag, med konflikterna lösta.
- Första releasen med riktig funktion (`staging → main`, #58).

## Vad gick mindre bra?

- Efter måndagen kom nästan inget in på GitHub. Ingen sa till att arbetet stod still.
- Ingen PR öppnades för #11 eller #13, så ingen kunde se eller hjälpa till med koden.
- #13 byggdes på en gammal version av `staging`, utan story 1. Det blir dubbelt arbete.
- Ingen standup loggades.

## Åtgärder till nästa sprint

| Åtgärd | Ansvarig |
|---|---|
| Uppdatera grenen från `staging` innan man börjar, och efter varje merge | Alla |
| Öppna en draft-PR första dagen man jobbar på ett kort | Alla |
| Den som inte kan jobba en dag säger det i Slack, så att PO kan planera om | Alla, PO följer upp |

## Ändringar i Definition of Done eller gruppkontrakt

- Inga.
