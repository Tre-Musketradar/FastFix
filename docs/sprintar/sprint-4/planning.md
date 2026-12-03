# Sprint planning: sprint 4

> **Ifylld i efterhand (2026-12-03).** Underlaget är PR:er, issues och commits på GitHub och teamets egna anteckningar. Det som inte går att se där står som *(fyll i)*.

**Datum:** måndag 2026-11-16
**Deltagare:** *(fyll i)*
**Product Owner denna sprint:** Jose Muñoz
**Scrum Master denna sprint:** Ermias Demessie

## Sprintmål

> Förvaltaren kan lägga till fastigheter och lägenheter, och varje roll ser sina egna ärenden.

## Kapacitet

Alla tillbaka efter sjukdomen i sprint 3. Ingen annan frånvaro antecknades.

## Från förra retron

- Fler kort som inte beror på varandra, så att arbetet kan gå parallellt.
- Små PR:er och granskning varje dag.

## Valda stories

| Issue | Story | Storlek | Ansvarig |
|---|---|---|---|
| #11 | 2 Lägga till fastighet | M | Martin |
| #12 | 3 Lägga till lägenheter | M | Martin |
| #13 | 4 Lägga till hyresgäst | M | Ermias |
| #16 | 7 Se mina ärenden (hyresgäst) | M | Jose |
| #17 | 8 Se alla öppna ärenden (förvaltare) | S | Martin |
| #19 | 10 Se tilldelade ärenden (tekniker) | S | Jose |
| #18 | 9 Tilldela tekniker | M | Martin |

**Totalt:** 2 S, 5 M, 0 L. Mer än förra sprintarna, men #16, #17 och #19 beror inte på #11–#13.

## Risker och osäkerheter

- #16, #17 och #19 behöver alla `Ticket`-entiteten. Jose gör den först (#66), sedan bygger de andra på den.
- #18 och #19 rör båda teknikerns ärenden. Vi måste säga vilka endpoints vi gör.
- #13: PR #64 bygger på en gammal `staging` och kompilerar inte.
