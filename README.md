# Fastfix — Felanmälan

> Felanmälan samlar alla fel i en fastighet på ett ställe. Hyresgästen anmäler, förvaltaren fördelar, teknikern åtgärdar, och alla ser status hela vägen.

Projekt i kursen **Producera och leverera mjukvara**. Repot innehåller frontend, backend och databas, och allt startar med ett kommando.

**Status:** Sprint 0 — uppstart och planering.

## Teamet

| Namn | GitHub |
|---|---|
| Jose Muñoz | [@JoseMunozO](https://github.com/JoseMunozO) |
| Martin Friis | [@MarFri8](https://github.com/MarFri8) |
| Ermias Demessie | [@EDebuger](https://github.com/EDebuger) |

## Roller

| Roll | Kan |
|------|-----|
| **Hyresgäst** | Skapa felanmälan, välja kategori och rum, ange om huvudnyckel får användas, följa status |
| **Tekniker** | Se tilldelade ärenden, ändra status, markera ärendet som åtgärdat |
| **Förvaltare** | Hantera fastigheter, lägenheter och användare, tilldela ärenden, stänga ärenden |

## Teknik

| Del | Teknik |
|-----|--------|
| Frontend (`frontend/`) | React 19, TypeScript, Vite, Tailwind CSS, ESLint |
| Backend (`backend/`) | Spring Boot (Java 21, Maven), Spring Security + JWT, Spring Data JPA, Flyway |
| Databas | PostgreSQL 17 |
| Lokal miljö | Docker Compose |
| CI | GitHub Actions: ett jobb för frontend, ett för backend |

Valen motiveras i [beslutsloggen](docs/beslutslogg.md).

## Kom igång

Krav: [Docker Desktop](https://www.docker.com/products/docker-desktop/) och Git.

```bash
git clone https://github.com/Tre-Musketradar/FastFix.git
cd FastFix
git checkout staging
cp .env.example .env
docker compose up --build
```

| Tjänst | Adress |
|--------|--------|
| Frontend | http://localhost:5173 |
| Backend (API) | http://localhost:8080/api |
| PostgreSQL | `localhost:5432` |
| Swagger UI | http://localhost:8080/swagger-ui.html (öppen, kräver ingen inloggning) |
| Adminer (se databasen) | http://localhost:8081 (system PostgreSQL, uppgifter från `.env`) |
| Testendpoint | http://localhost:8080/api/ping (öppen, kräver ingen inloggning) |

**Fungerar allt?** http://localhost:5173 visar inloggningssidan. Längst ner ska det stå `Backend: ok · Databas: PostgreSQL 17… · Användare: 3`. Logga in med `forvaltare@felanmalan.se` / `test1234`. Står det rätt når frontend backend, och backend kan läsa från databasen. Står det "Backend svarar inte" har backend inte startat än: vänta en stund och ladda om sidan.

Stoppa med `Ctrl+C`. Nollställ databasen med `docker compose down -v`.

### Behöver jag installera Java (JDK)?

Projektet använder **JDK 21** överallt: `backend/pom.xml` (`<java.version>21</java.version>`), Docker (`eclipse-temurin-21`) och CI (`java-version: 21`).

- **Startar du bara projektet med `docker compose up --build`?** Då behöver du ingen JDK på datorn. Docker har sin egen.
- **Ska du koda backend i IDE:n eller köra `./mvnw` direkt?** Då behöver du JDK 21. Använd Eclipse Temurin 21, samma som Docker och CI.
  - Mac: `brew install --cask temurin@21`
  - Windows: installationsprogrammet från https://adoptium.net (version 21 LTS)
  - IntelliJ: *File → Project Structure → SDK → Download JDK → version 21, Eclipse Temurin*
- **Kontrollera:** `java -version` ska visa `21.x`.

Har du en annan version installerad, t.ex. 17 eller 25, välj 21 för det här projektet. Med 17 går det inte att bygga. I IntelliJ väljer du SDK per projekt, så du behöver inte avinstallera något.

### Uppdatera efter `git pull`

När någon har lagt till ett bibliotek räcker det att köra det här (kopiera och klistra in från projektets rotmapp):

```bash
git checkout staging && git pull
docker compose up --build -V
```

`-V` behövs: utan den återanvänder Docker den gamla `node_modules` och frontend hittar inte de nya biblioteken. Kör också `cd frontend && npm ci` om du kör Vite lokalt eller vill att editorn ska hitta typerna. IntelliJ hämtar backendens bibliotek själv (eller klicka på "Reload Maven Project").

### Testdata

[`db/testdata.sql`](db/testdata.sql) fyller databasen med påhittade men realistiska data, så att man kan testa vyerna utan att skapa allt för hand. Kör det när databasen är igång (från projektets rotmapp):

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /db/testdata.sql'
```

**Varning:** filen tömmer alla tabeller först. Det du har skapat själv försvinner. Kör den igen när du vill börja om från samma data.

Alla användare har lösenordet `test1234`. En per roll att logga in med (de tre finns även utan testdatan, se nedan):

| E-post | Roll | Namn |
|---|---|---|
| `forvaltare@felanmalan.se` | Förvaltare (MANAGER) | Maria Lindqvist |
| `tekniker@felanmalan.se` | Tekniker (TECHNICIAN) | Ali Hassan |
| `hyresgast@felanmalan.se` | Hyresgäst (TENANT) | Anna Karlsson, Solrosen lgh 1001 |

Innehåll: 16 användare (2 förvaltare, 3 tekniker och 11 hyresgäster, varav en utan lägenhet), 3 fastigheter, 13 lägenheter (3 lediga), 16 ärenden i alla statusar, kategorier och prioriteter, statushistorik för varje ärende och 11 kommentarer. Se dem i Adminer (http://localhost:8081).

Mer om Docker, databasen och inloggningen: [instruktionsboken](docs/databas-och-docker.md).

De tre användarna i tabellen skapas automatiskt av Flyway (`V2__seed.sql`) första gången backend startar, tillsammans med fastigheten Solrosen och lägenhet 1001. Testdatan lägger till resten.

Filen körs inte automatiskt och är bara till för utveckling. Ändras databasschemat (en ny Flyway-migration) ska `db/testdata.sql` uppdateras i samma PR.

### Jobba med en del i taget

```bash
# Jobbar med backend: databas i Docker, backend i IntelliJ
docker compose up db

# Jobbar med frontend: databas och backend i Docker, Vite lokalt
docker compose up db backend
cd frontend && npm install && npm run dev
```

### Kontroller före PR

```bash
cd frontend && npm run lint && npm run typecheck && npm test && npm run build
cd backend && ./mvnw verify
```

Samma kontroller körs i CI.

## Arbetsflöde

```
feature/<namn>  ──PR──▶  staging  ──PR──▶  main
```

- Skapa alltid din gren från `staging`.
- Direkt push till `main` och `staging` är blockerad.
- Varje PR granskas av minst en annan person och CI måste vara grönt.
- Dokumentation skrivs på svenska, commit-meddelanden och PR:er på engelska.

Mer information i [CONTRIBUTING.md](docs/CONTRIBUTING.md) och [uppstart.md](docs/uppstart.md).

## Deploy (Render + Neon)

Så här publicerar man appen gratis på internet, utan att ändra någon kod:

| Del | Tjänst | Typ |
|---|---|---|
| Databas | [Neon](https://neon.com) | PostgreSQL (gratis) |
| Backend | [Render](https://render.com) | Web Service med `backend/Dockerfile` (gratis) |
| Frontend | Render | Static Site som skickar vidare `/api/*` till backend (gratis) |

Frontend anropar alltid `/api/...` på sin egen adress. Static Site skickar vidare de anropen till backend (en *rewrite*), så det behövs ingen CORS och ingen backendadress i frontendkoden.

Deploya från `main` (som bara uppdateras via release-PR från `staging`).

### 1. Databasen i Neon

1. Skapa ett konto och ett projekt på Neon. Välj PostgreSQL 17 och en region i Europa (t.ex. Frankfurt).
2. Öppna **Connect** och stäng av **Connection pooling**. Flyway ska använda den direkta anslutningen: värdnamnet får **inte** innehålla `-pooler`.
3. Neon visar en adress i formen `postgresql://ANVÄNDARE:LÖSENORD@VÄRD/DATABAS?sslmode=require`. Spara de fyra delarna, de behövs i steg 2.

Tabellerna skapas inte här: Flyway skapar dem när backend startar första gången.

### 2. Backend på Render (Web Service)

1. Skapa ett konto på Render och koppla det till GitHub (organisationen Tre-Musketradar).
2. **New → Web Service**, välj repot och fyll i:

   | Fält | Värde |
   |---|---|
   | Name | `felanmalan-backend` (blir en del av adressen) |
   | Branch | `main` |
   | Root Directory | `backend` |
   | Language | Docker |
   | Instance Type | Free |
   | Health Check Path (under Advanced) | `/actuator/health` |

3. Lägg till miljövariablerna (**Environment**). De ligger bara hos Render, aldrig i repot:

   | Nyckel | Värde |
   |---|---|
   | `SPRING_DATASOURCE_URL` | `jdbc:postgresql://VÄRD/DATABAS?sslmode=require` (från Neon, utan användare och lösenord) |
   | `SPRING_DATASOURCE_USERNAME` | användaren från Neon |
   | `SPRING_DATASOURCE_PASSWORD` | lösenordet från Neon |
   | `JWT_SECRET` | en lång slumpad sträng, minst 32 tecken, t.ex. från `openssl rand -base64 48` |
   | `PORT` | `8080` (backend lyssnar på 8080, Render använder annars 10000) |

4. **Create Web Service**. Första bygget tar några minuter. Klart när loggen visar att Flyway har kört `V1`–`V3` och `https://felanmalan-backend.onrender.com/actuator/health` svarar `{"status":"UP"}`.

### 3. Frontend på Render (Static Site)

1. **New → Static Site**, samma repo:

   | Fält | Värde |
   |---|---|
   | Name | `felanmalan` |
   | Branch | `main` |
   | Root Directory | `frontend` |
   | Build Command | `npm ci && npm run build` |
   | Publish Directory | `dist` |

2. Miljövariabel: `NODE_VERSION` = `24` (samma som i CI).
3. Under **Redirects/Rewrites**, lägg till två regler i **den här ordningen** (den första måste stå överst):

   | Source | Destination | Action |
   |---|---|---|
   | `/api/*` | `https://felanmalan-backend.onrender.com/api/*` | Rewrite |
   | `/*` | `/index.html` | Rewrite |

   Den första skickar API-anropen till backend (inklusive `Authorization`). Den andra gör att sidor som `/tickets` och `/properties/1` fungerar när man laddar om dem.
4. **Create Static Site**. Appen finns sedan på `https://felanmalan.onrender.com`.

### 4. Användare och testdata

Efter första starten finns de tre användarna från `V2__seed.sql`, men de har lösenordet `test1234`, som står i det här publika repot. **Byt lösenord innan ni delar adressen.**

1. Vill ni ha hela testdatan (16 användare, ärenden, kommentarer): kör `db/testdata.sql` mot Neon, antingen genom att klistra in filen i Neons **SQL Editor** eller med `psql "ADRESSEN-FRÅN-NEON" -f db/testdata.sql`. Filen tömmer alla tabeller först.
2. Byt lösenord för alla användare i Neons SQL Editor (byt `NYTT-LÖSENORD`):

   ```sql
   CREATE EXTENSION IF NOT EXISTS pgcrypto;
   UPDATE users SET password_hash = crypt('NYTT-LÖSENORD', gen_salt('bf', 10));
   ```

   `crypt(..., gen_salt('bf'))` ger en BCrypt-hash, samma format som backend använder. Det nya lösenordet ger ni till läraren direkt, inte i repot eller i en issue.

Det lokala lösenordet (`test1234`) påverkas inte: det här ändrar bara databasen i Neon.

### Deploya en ny version

1. Gör en release-PR `staging → main` och merga den som vanligt.
2. Render bygger om backend och frontend automatiskt när `main` ändras (**Auto-Deploy**, på som standard). Följ bygget under **Events** för varje tjänst.
3. Nya Flyway-migrationer (`V4__...`) körs automatiskt mot Neon när den nya backenden startar. Testdatan körs aldrig automatiskt.

### Bra att veta

- **Viloläge:** gratistjänster på Render somnar efter 15 minuter utan trafik och tar ungefär en minut att vakna. Öppna `/actuator/health` på backend en stund före en demo eller review. Neon pausar också databasen när den inte används, men vaknar på några sekunder.
- **Fel `502` eller sidan svarar inte:** backend har somnat eller startar fortfarande. Vänta en minut och ladda om.
- **Inloggningen fungerar inte alls:** kontrollera att `/api/*`-regeln står **före** `/*` och att adressen i den pekar på backend.
- **Backend startar inte:** titta i loggen under **Logs**. Vanligast är fel `SPRING_DATASOURCE_URL` (saknar `jdbc:` eller `?sslmode=require`, eller använder `-pooler`-värden) eller ett för kort `JWT_SECRET`.
- **Backend startar om av sig själv (slut på minne):** gratisinstansen har 512 MB. Lägg då till miljövariabeln `JAVA_TOOL_OPTIONS` = `-Xmx300m` så att Java håller sig under gränsen.

## Dokumentation

| Dokument | Innehåll |
|----------|----------|
| [Projektet i korthet](docs/introduktion.md) | Sammanfattning: vad vi bygger, hur vi jobbar, teknik och beslut |
| [Att diskutera](docs/att-diskutera.md) | Förslag som gruppen ska ta ställning till |
| [Dokumentregister](docs/dokumentregister.md) | Alla dokument, med datum då de lades till |
| [Gruppkontrakt](docs/gruppkontrakt.md) | Hur vi samarbetar |
| [Definition of Done](docs/definition-of-done.md) | När en story räknas som klar |
| [MVP](docs/mvp.md) | Vad som ingår i första versionen |
| [Databasschema](docs/databasschema.md) | Tabeller och relationer |
| [Beslutslogg](docs/beslutslogg.md) | Viktiga beslut och varför |
| [Sprintar](docs/sprintar/) | Planning, standups, review och retro per sprint |
| [Individuella reflektioner](docs/reflektioner/) | En per person, lämnas in vecka 8 |
| [Projektförslag](docs/projektforslag.md) | Bakgrund, roller, MoSCoW och risker |
| [User stories](docs/user-stories.md) | Ordnad backlog med acceptanskriterier, prioritet och storlek |
| [Frontendplan](docs/frontend-plan.md) | Vyer per roll, mappstruktur och plan per sprint |
| [Uppstart](docs/uppstart.md) | Hur repot sattes upp |

## Board

[Felanmälan i GitHub Projects](https://github.com/orgs/Tre-Musketradar/projects/3)
