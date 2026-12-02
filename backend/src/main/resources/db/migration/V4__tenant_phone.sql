-- #93: Telefonnummer är valfritt; befintliga hyresgäster behåller NULL.
ALTER TABLE users ADD COLUMN phone VARCHAR(40);
