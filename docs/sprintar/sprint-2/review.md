# Sprint review: sprint 2

<!--
  INSTRUKTION
  Del 1 fylls i INNAN reviewn, senast söndag kväll. Det är ert manus.
  Del 2 fylls i UNDER eller DIREKT EFTER reviewn.

  Reviewn med läraren är ungefär 20 minuter:
  - Sprintmål och vad som blev klart (2 min)
  - Demo av fungerande mjukvara (10 min)
  - Feedback och frågor (8 min)

  Visa bara stories som uppfyller Definition of Done. Halvfärdigt redovisas under "Blev inte klart".
  Demot ska köras på riktigt, inte med skärmdumpar. Testa det innan.
-->

> **Ifylld i efterhand (2026-12-03).** Underlaget är PR:er, issues och commits på GitHub och teamets egna anteckningar.

**Datum:** måndag 2026-11-09
**Deltagare:** Jose Muñoz, Martin Friis, Ermias Demessie

## Del 1: Förberedelse

### Sprintmål

> Story 1 (inloggning med roll) är granskad och mergad, och förvaltaren kan lägga till fastigheter och lägenheter.

**Uppnåddes sprintmålet?** Delvis. Story 1 blev klar, fastigheter och lägenheter inte.

### Blev klart

| Issue | Story | Visas av |
|---|---|---|
| #9 | U1: Inloggning med JWT (beslut #8, PR #47) | Jose |
| #6 | 1 Logga in med roll (PR #48–#56, release #58 till `main`) | Jose |

Story 1 och U1 granskades och mergades på måndagen 2026-11-02 och stängdes samma dag. `main` har inloggningen för alla tre rollerna.

### Blev inte klart

| Issue | Story | Varför inte klar | Vad händer med den? |
|---|---|---|---|
| #11 | 2 Lägga till fastighet | Backend påbörjad (Martin, 2026-11-02), ingen PR | Fortsätter i sprint 3 |
| #12 | 3 Lägga till lägenheter | Inte påbörjad. Bygger på #11 | Fortsätter i sprint 3 |
| #13 | 4 Lägga till hyresgäst | Påbörjad (Ermias, 2026-11-02 och 2026-11-04), ingen PR. Grenen bygger på en gammal `staging` | Fortsätter i sprint 3, ska byggas om på `User` och `SecurityConfig` från story 1 |

Efter måndagen kom inga fler commits eller PR:er under veckan.

### Demoplan

1. Förvaltaren, hyresgästen och teknikern loggar in från `main` och får var sin startsida.
2. Fel lösenord ger ett tydligt felmeddelande, och utan inloggning skickas man till inloggningssidan.

### Frågor till läraren

- Inga antecknade.

## Del 2: Efter reviewn

### Feedback

- Läraren följde upp hur appen gick: vi visade vad som var klart och vad som pågick och fick feedback på det. Inga särskilda ändringar kom från mötet.

### Ändringar i backloggen

- Inga.
