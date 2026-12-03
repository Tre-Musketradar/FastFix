-- #95: förnamn och efternamn i egna kolumner (tabellen över hyresgäster visar dem separat).
-- name finns kvar och är "förnamn efternamn": inloggning, historik och kommentarer använder den.
-- Kolumnerna får vara NULL, så att äldre INSERT (t.ex. i tester) som bara anger name fungerar.
ALTER TABLE users
    ADD COLUMN first_name VARCHAR(50),
    ADD COLUMN last_name  VARCHAR(50);

-- Befintliga användare: första ordet blir förnamn, resten efternamn.
UPDATE users
SET first_name = split_part(btrim(name), ' ', 1),
    last_name  = CASE
                     WHEN position(' ' IN btrim(name)) > 0
                         THEN btrim(substring(btrim(name) FROM position(' ' IN btrim(name)) + 1))
                     ELSE ''
                 END;
