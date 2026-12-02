# LaTeX → Google Docs

Supportato anche `\begin{aligned} … \end{aligned}`: anteprima con allineamento KaTeX, copia Google Docs come equazioni native su righe separate (senza allineamento delle colonne `&`), testo semplice con a capo e DOCX con righe matematiche sovrapposte. La copia segnala la differenza di allineamento. Sono ora presenti 37 test automatici.

## Nuove strutture (8 ottobre 2026)

Supportati `\binom`, `\dbinom`, `\tbinom` e percentuali scritte come `%` o `\%`. Verificata la copia reale in Google Docs di un binomiale con percentuale e delle due formule di algebra relazionale fornite dall’utente. Per `\substack`, la copia diretta conserva le condizioni in un pedice unico separandole con `;` e mostra un avviso esplicito. Anteprima e DOCX conservano le righe sovrapposte; il DOCX usa `m:eqArr`. L’importazione di tale struttura DOCX in Docs non è stata verificata. Al momento di questo aggiornamento (8 ottobre 2026), i test automatici erano 34.

## Copia diretta delle equazioni

1. Incolla LaTeX o appunti nell’editor.
2. Premi **Seleziona per Google Docs** (oppure Ctrl+Invio).
3. Premi **Ctrl+C**.
4. In Google Docs premi **Ctrl+V**, senza usare Incolla senza formattazione.

Non occorre scaricare o importare file. La copia dall’anteprima contiene strutture matematiche native, non immagini o solo Unicode. Il gesto reale Ctrl+C è necessario: nel browser integrato la copia programmatica non aggiornava correttamente gli appunti, pur restituendo successo. Per questo il pulsante seleziona l’anteprima e chiede esplicitamente Ctrl+C.

La copia esporta l’intera anteprima. Le formule inline rimangono dentro la prosa; le display vengono separate da paragrafi. Il tema scuro non viene copiato. Sono scritti negli appunti il MIME interno application/x-vnd.google-docs-document-slice-clip+wrapped e un fallback text/plain. Il payload matematico viene generato localmente dall’albero MathML di KaTeX, con comandi strutturali per frazioni, radici, indici, esponenti, limiti e sommatorie. Non contiene identificatori di account, URL di documenti o token di accesso.

## Verifiche reali in Google Docs

Il 5 ottobre 2026 è stato usato esclusivamente un documento vuoto creato per la prova, intitolato Prova copia equazioni LaTeX. È stato verificato il flusso app → Ctrl+C → Ctrl+V in Google Docs → copia del risultato da Docs. Le strutture matematiche restituite da Docs corrispondono a quelle generate dall’app per la formula L_1 * L_2, Bayes, unione/intersezione, sommatoria, limite, contenuto misto e un’espressione con frazioni, radice, indici ed esponenti annidati. Il salvataggio in Drive e la ricarica del documento sono stati verificati per la formula dell’utente. Non sono stati aperti altri documenti né modificate le impostazioni di condivisione.

## Limiti

Questa modalità usa un formato interno non documentato pubblicamente da Google e può smettere di funzionare se Google lo cambia. È stata verificata nel browser integrato basato su Chromium; Chrome ed Edge restano da verificare separatamente. Radici di grado diverso da due, matrici, accenti e alcune altre strutture non sono ancora implementati nella copia diretta. L’app li segnala invece di convertirli silenziosamente in equazioni sbagliate. Per alcuni casi supportati dall’esportatore, rimane il pulsante Scarica file con equazioni (DOCX con OMML); la sua importazione finale in Docs non è stata verificata.

Copia come testo scrive solo text/plain con Unicode modificabile. Le frazioni vengono linearizzate in (numeratore)/(denominatore). Questa modalità non crea equazioni native.

## Avvio Windows

Per avviare il progetto serve Node.js 22.12 o successivo. Installa Git e Node.js, poi esegui da un terminale:

```sh
git clone https://github.com/fraa33/latex-docs.git
cd latex-docs
npm ci
npm run dev
```

Apri l'indirizzo locale stampato da Vite (normalmente <http://127.0.0.1:5173>). Su Windows puoi anche usare `Avvia.cmd` nella cartella del progetto. Se PowerShell blocca `npm.ps1`, usa `npm.cmd ci` e `npm.cmd run dev`. Per fermare il server premi Ctrl+C.

Il salvataggio degli appunti e del tema avviene localmente nel browser. Non occorre accedere a Google dall’app.

## File e test

- core.js: rilevamento e conversione Unicode.
- docs-clipboard.js: generazione del formato matematico per Docs.
- docx-export.js: esportazione Word opzionale.
- app.js, index.html e style.css: interfaccia italiana, anteprima e tema.
- tests.test.js, export.test.js, docs-clipboard.test.js e structures.test.js: suite di test automatici; il conteggio effettivo è riportato da `npm test`.
- browser-test.js: test isolati della copia Unicode e download Word.

`npm test` esegue le verifiche automatiche; `npm run build` genera `dist`. Controlla l'esito di entrambi i comandi dopo ogni modifica. I test automatici controllano anche gli indici delle strutture nel formato interno, la conservazione del testo misto, gli errori e l’assenza di identificativi/account/token nel payload. Le verifiche Google Docs sono state eseguite nel browser autenticato separatamente e non accedono ai file del tuo account tramite gli script di test locali.

