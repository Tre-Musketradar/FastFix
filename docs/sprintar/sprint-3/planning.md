# Sprint planning: sprint 3

> **Ifylld i efterhand (2026-12-03).** Underlaget är PR:er, issues och commits på GitHub och teamets egna anteckningar.

**Datum:** måndag 2026-11-09
**Deltagare:** Jose Muñoz, Martin Friis, Ermias Demessie
**Product Owner denna sprint:** Jose Muñoz
**Scrum Master denna sprint:** Ermias Demessie

## Sprintmål

> Förvaltaren kan lägga till fastigheter och lägenheter, och hyresgäster kan kopplas till en lägenhet.

Samma mål som sprint 2 utan story 1: korten från sprint 2 fortsätter.

## Kapacitet

Alla var med på mötet med läraren på måndagen. Från tisdag–onsdag blev hela gruppen sjuk resten av veckan, så nästan inget arbete blev gjort (se [standup.md](standup.md)).

## Från förra retron

- Uppdatera grenen från `staging` innan man börjar, och efter varje merge.
- Öppna en draft-PR första dagen man jobbar på ett kort.
- Den som inte kan jobba en dag säger det i Slack, så att PO kan planera om.

## Valda stories

| Issue | Story | Storlek | Ansvarig |
|---|---|---|---|
| #11 | 2 Lägga till fastighet | M | Martin |
| #12 | 3 Lägga till lägenheter | M | Martin |
| #13 | 4 Lägga till hyresgäst | M | Ermias |

**Totalt:** 0 S, 3 M, 0 L (samma kort som i sprint 2)

## Risker och osäkerheter

- #11 → #12 → #13 är en kedja. Blir #11 sen blir allt sent.
- #13 måste byggas om på `User`, `Role` och `SecurityConfig` från story 1.
