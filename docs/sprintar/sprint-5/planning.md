# Sprint planning: sprint 5

> **Ifylld i efterhand (2026-12-03).** Underlaget är PR:er, issues och commits på GitHub och teamets egna anteckningar. Det som inte går att se där står som *(fyll i)*.

**Datum:** måndag 2026-11-23 (Teams)
**Deltagare:** *(fyll i)*
**Product Owner denna sprint:** Jose Muñoz
**Scrum Master denna sprint:** Ermias Demessie

Förslaget som planeringen utgick från står i [veckoplan.md](veckoplan.md).

## Sprintmål

> Alla Must-stories (MVP:n) är klara och mergade, plus några Should. En hyresgäst kan anmäla ett fel, förvaltaren tilldelar en tekniker, teknikern ändrar status och förvaltaren stänger ärendet, och alla ser historiken.

## Kapacitet

- Ermias var utan dator från 2026-11-24 och tidigast tillbaka 2026-11-25.
- Sista sprinten före leveransen vecka 8.

## Från förra retron

- Säg på standupen vilka filer och endpoints du ska ändra. Beroenden skrivs in i issuen.
- Backendtester skapar sin egen data.
- Beskrivande PR-titlar på engelska och ifylld DoD.

## Valda stories

| Ordning | Issue | Story | Storlek | Ansvarig |
|---|---|---|---|---|
| 1 | #18 | 9 Tilldela tekniker | M | Martin |
| 2 | #20 | 11 Ändra status | M | Jose |
| 3 | #22 | 13 Stänga ärende | S | Jose |
| 4 | #21 | 12 Se ärendets historik | S | Martin |
| 5 | #13 | 4 Lägga till hyresgäst | M | Ermias |
| 6 | #14 | 5 Skapa felanmälan | M | Ermias |
| 7 | #15 | 6 Ange huvudnyckel | S | Ermias |

**Should om det finns tid:** #24 Filtrera och söka, #26 Ändra och ta bort fastigheter och lägenheter, #23 Kommentera ärende.

**Totalt:** 3 S, 4 M, 0 L

## Risker och osäkerheter

- #14 är kärnan i appen, och Ermias har tre kort samtidigt som han saknar dator i början av veckan.
- #18, #20, #22 och #21 rör alla status och `status_history`. Alla skriver historiken på samma sätt, så att #21 bara behöver läsa den.
