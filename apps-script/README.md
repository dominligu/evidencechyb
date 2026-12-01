# Dovolená v Google Sheets

1. Přidejte `vacation-endpoint.gs` do Apps Script projektu, který obsluhuje aplikaci.
2. V `doPost` routeru přidejte následující akce po parsování požadavku a získání spreadsheetu. `request` a `ss` nahraďte názvy používanými ve vašem routeru:

   ```js
   if (request.action === "getVacationBalance") {
     return getVacationBalance(request, ss);
   }

   if (request.action === "requestVacation") {
     return handleRequestVacation(request, ss);
   }

   if (request.action === "decideVacation") {
     return handleVacationDecision(request, ss);
   }
   ```

   Vložte je před běžné přihlášení a ostatní výchozí větve. Nevkládejte je do `doGet`. V projektu ponechte pouze jednu definici `doGet(e)`.
3. List `DOVOLENÁ` má jeden řádek na každý den dovolené a musí obsahovat záhlaví `osčíslo` (nebo `osobní číslo`), `JMÉNO`, `DATUM` a `STAV`. Povolené hodnoty ve `STAV` jsou `Čeká na schválení`, `Schváleno` a `Zamítnuto`. Při prvním volání endpointu se na konec listu automaticky přidá sloupec `ID žádosti`. Všechny dny jednoho vícedenního požadavku sdílejí stejné ID, takže rozhodnutí změní stav celé žádosti najednou. Existující řádky s prázdným stavem se kvůli zachování započítají jako schválené.
4. Zaměstnanec žádá dovolenou přes aplikaci. Pro každý den žádosti se uloží nový řádek se stavem `Čeká na schválení`; po obnovení aplikace zůstane žádost zobrazena se stavem. Superadmin ji může schválit nebo zamítnout; server oprávnění ověřuje, nestačí pouze skrýt tlačítka. Schválené žádosti se započítají do vyčerpané nebo naplánované dovolené, čekající se započítají jako rezervované a zamítnuté se nezapočítají.
5. Uložte změny a nasaďte novou verzi webové aplikace Apps Script. Změny pouze v repozitáři se do již nasazeného endpointu nepropíší.

Nárok 25 dní se počítá samostatně pro každý kalendářní rok. Půlden se ukládá jako `Půlden YYYY-MM-DD HH:MM-HH:MM` a započítává se jako 0,5 dne. Počítají se kalendářní dny včetně víkendů, jeden zápis může obsahovat nejvýše 25 dní a duplicitní datum stejného zaměstnance se odmítne. Zaměstnancům bude karta dostupná od 1. 1. 2027; superadmin ji může používat dříve.

## Fotky u nahlášení přínosu

1. Přidejte `benefit-photo-endpoint.gs` do stejného Apps Script projektu jako hlavní `doPost`.
2. Účet, pod kterým je webová aplikace Apps Script nasazená, musí mít přístup k Drive složce `Fotky z E-skladník`. Lidé, kteří mají fotky zobrazovat v aplikaci, také potřebují oprávnění ke čtení složky; nenastavujte veřejný přístup „kdokoli s odkazem“.
3. V `doPost` nahraďte stávající větev `benefit`, která přímo volá `appendRow`, tímto:

   ```js
   if (request.action === "benefit") {
     return handleBenefitSubmission(request, ss);
   }
   ```

4. V mapování přínosů v `doPost` doplňte do objektu přínosu odkaz z nového sloupce G:

   ```js
   photo: benefitsData[i][6] || "",
   ```

   Stejnou vlastnost přidejte do mapování přínosů v `handleAdminViewEmployee` podle aktualizovaného `admin-view-endpoint.gs`. Pokud sloupec G listu `PRINOSY` dosud nemá záhlaví, první nové nahlášení ho nastaví na `Foto`.
5. Uložte změny a nasaďte novou verzi webové aplikace Apps Script. Změny pouze v repozitáři se do již nasazeného endpointu nepropíší.

Aplikace zmenší fotku před odesláním; Apps Script ji uloží do uvedené složky a do listu `PRINOSY` zapíše její odkaz. Formulář přijímá JPG, PNG a WebP, nejvýše jednu fotku k přínosu.

## Převod listopadových bodů do prosince 2026

1. Přidejte `attendance-december-endpoint.gs` do stejného Apps Script projektu jako hlavní `doPost`.
2. V `doPost` po parsování požadavku a získání spreadsheetu přidejte:

   ```js
   if (request.action === "getDecemberAttendance") {
     return handleDecemberAttendance(request, ss);
   }
   ```

3. List `Docházka` musí mít osobní číslo ve sloupci A, jméno ve sloupci B a listopadové body ve sloupci C. Při prvním volání skript nastaví hlavičky D–G, vypočítá zůstatek listopadových bodů do D, převede ho do E, zachová ručně zapsané prosincové body ve F a pro všechny zaměstnance nastaví v G vzorec `=Eřádek+Fřádek`. List `Chyby` musí mít stejné sloupce jako v aplikaci: osobní číslo v A, datum řešení v D a kategorii v E.
4. Aplikace používá G jako celkový počet bodů pouze v prosinci 2026. Volání ověřuje PIN zaměstnance; při zobrazení zaměstnance administrátorem ověřuje účet administrátora.
5. Uložte změny a nasaďte novou verzi Apps Script webové aplikace. Nasaďte také aktualizovanou webovou aplikaci. Po prosinci 2026 je možné list `Docházka` smazat nebo obnovit jeho běžnou strukturu.
