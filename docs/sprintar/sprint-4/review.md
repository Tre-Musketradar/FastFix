# Sprint review: sprint 4

> **Ifylld i efterhand (2026-12-03).** Underlaget är PR:er, issues och commits på GitHub och teamets egna anteckningar.

**Datum:** måndag 2026-11-23 (Teams, demo för handledaren)
**Deltagare:** Jose Muñoz, Martin Friis, Ermias Demessie

## Del 1: Förberedelse

### Sprintmål

> Förvaltaren kan lägga till fastigheter och lägenheter, och varje roll ser sina egna ärenden.

**Uppnåddes sprintmålet?** Ja. Fem stories klara. Detaljerna står i [veckoplan.md](veckoplan.md).

### Blev klart

| Issue | Story | Visas av |
|---|---|---|
| #11 | 2 Lägga till fastighet | Martin |
| #12 | 3 Lägga till lägenheter | Martin |
| #16 | 7 Se mina ärenden (hyresgäst) | Jose |
| #17 | 8 Se alla öppna ärenden (förvaltare) | Martin |
| #19 | 10 Se tilldelade ärenden (tekniker) | Jose |

### Blev inte klart

| Issue | Story | Varför inte klar | Vad händer med den? |
|---|---|---|---|
| #18 | 9 Tilldela tekniker | PR #73 krockar med #70/#71 (samma endpoint för teknikern) | Martin tar bort sin teknikerlista och uppdaterar från `staging`. Mergad 2026-11-24 |
| #13 | 4 Lägga till hyresgäst | PR #64 kompilerar inte och bygger på en gammal `staging` | Ermias gör om den från `staging` i sprint 5 |

### Demoplan

Från `staging` med testdatan (Docker-backend och `vite preview`):

1. Förvaltaren Maria loggar in, lägger till en fastighet och en lägenhet.
2. Hon ser alla öppna ärenden i sina fastigheter, nya först, och söker och filtrerar på fastighet.
3. Hyresgästen Anna ser sina ärenden och öppnar detaljerna.
4. Teknikern Ali ser sina uppdrag med adress, prioritet och huvudnyckel.

### Frågor till läraren

- Inga antecknade.

## Del 2: Efter reviewn

### Feedback

- Läraren följde upp hur appen gick: vi visade vad som var klart och vad som pågick och fick feedback på det. Inga särskilda ändringar kom från mötet.

### Ändringar i backloggen

- #14 Skapa felanmälan: rummet blir ett fritt textfält (PO-beslut 2026-11-24, PR #76).
