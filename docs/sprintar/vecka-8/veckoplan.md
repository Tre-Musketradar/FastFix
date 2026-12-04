# Veckoplan: vecka 8 (leverans)

Vecka 8 började måndag 2026-11-30, efter sprint 5. Det är ingen egen sprint: vi gjorde klart det som blev kvar från sprint 5 och de Should-kort som hanns med före leveransen. Filen skrevs i efterhand (2026-12-03).

| Roll | Vem |
|---|---|
| Product Owner (PO) | Jose Muñoz |
| Scrum Master (SM) | Ermias Demessie |
| Utvecklare | Alla tre |

## Klart under veckan

| Story | Vad användaren kan nu | PR:er | Vem |
|---|---|---|---|
| #25 Översikt för förvaltaren (Should) | Förvaltaren ser en översikt över ärendena i sina fastigheter | #86 | Martin |
| #26 Ändra och ta bort fastigheter och lägenheter (Should) | Förvaltaren ändrar och tar bort fastigheter och lägenheter. Det går inte att ta bort något som har ärenden eller hyresgäst | #88, #91 | Martin, Jose |
| #23 Kommentera ärende (Should) | Alla tre rollerna skriver och läser kommentarer på ett ärende | #89, #90 | Jose |
| #28 T2: Deploy | Instruktioner i README för Render + Neon (ingen riktig driftsättning, PO-beslut) | #92 | Jose |
| #93 Visa hyresgästens profil (Should, ny) | Förvaltaren ser namn, telefon och e-post för hyresgästen i en lägenhet | #94 | Martin |
| #95 Hantera och visa alla hyresgäster (Should, ny) | Förvaltaren ser alla sina hyresgäster i en tabell, ändrar dem, flyttar dem till en ledig lägenhet och tar bort dem som inte har någon historik | #97, #98, #99 | Jose |
| #14 Skapa felanmälan (Must) | Hyresgästen anmäler ett fel med kategori, rum och beskrivning. Historiken får raden "Ny" | #100, #101 | Ermias, Jose |
| #15 Ange huvudnyckel (Must) | Ja/Nej är obligatoriskt och har inget förval. Teknikern ser valet på sitt kort | #100 | Ermias |
| #24 Filtrera och söka ärenden (Should) | Förvaltaren filtrerar öppna ärenden på status, kategori och fastighet och söker i texten | #104 | Jose |

**Alla Must-kort är klara**, och sex av sju Should-kort (bara #27 Bifoga bild är kvar).

## Pull requests

| Datum | PR | Vad | Vem |
|---|---|---|---|
| 2026-12-01 | #86 | Förvaltarens översikt (#25) | Martin |
| 2026-12-01 | #88 | Ändra och ta bort fastigheter och lägenheter (#26) | Martin |
| 2026-12-02 | #89, #90 | Kommentarer: API och vy (#23) | Jose |
| 2026-12-02 | #91 | Tydliga felmeddelanden för fastigheter och lägenheter (#26) | Jose |
| 2026-12-02 | #92 | Deployinstruktioner för Render + Neon (#28) | Jose |
| 2026-12-02 | #94 | Hyresgästens profil och telefonnummer (#93) | Martin |
| 2026-12-03 | #97 | Story 22 och 23 i backloggen | Jose |
| 2026-12-03 | #98, #99 | Hyresgäster: förnamn och efternamn, lista, ändra, flytta, ta bort (#95) | Jose |
| 2026-12-03 | #100 | Skapa felanmälan och huvudnyckel (#14, #15) | Ermias |
| 2026-12-03 | #101 | Formatering och städning efter #100 | Jose |
| 2026-12-03 | #102, #103 | Martins och Ermias reflektioner | Martin, Ermias |
| 2026-12-03 | #104 | Filter på status och kategori (#24) | Jose |

Stängda utan merge: #87 (ersattes av #100) och #96 (dubblett av #94).

## Kvar i backloggen

| Story | Prioritet | Varför inte gjord |
|---|---|---|
| #27 Bifoga bild | Should (L) | Störst av Should-korten. Kräver lagring av filer |
| #29 Prioritet med SLA | Could | Ingen tid |
| #30 E-postnotis vid statusändring | Could | Ingen tid |
| #31 Statistik: snittid till åtgärd | Could | Ingen tid |

## Att ta med till reflektionen

- När ett kort låg still (#14) hjälpte det att skriva en guide med konkreta steg i stället för att ta över koden. Ermias gjorde klart #14/#15 själv.
- Nya stories (#93, #95) kom in sent. De skrevs in i backloggen som Should med acceptanskriterier innan de byggdes.
- Fler PR:er granskades inom några timmar än i början av kursen.
