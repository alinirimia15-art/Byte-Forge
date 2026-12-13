const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const port = 8080;

app.set("view engine", "ejs");

console.log("Folder index.js", __dirname);
console.log("Folder curent (de lucru)", process.cwd());
console.log("Cale fisier", __filename);

const vect_foldere = ["temp", "logs", "backup", "fisiere_uploadate"];
for (const folder of vect_foldere) {
    const caleFolder = path.join(__dirname, folder);
    if (!fs.existsSync(caleFolder)) {
        fs.mkdirSync(caleFolder, { recursive: true });
    }
}

app.use("/resurse", express.static(path.join(__dirname, "resurse")));

const obGlobal = {
    obErori: null
};

function initErori() {
    const caleJson = path.join(__dirname, "resurse", "json", "erori.json");
    const continut = fs.readFileSync(caleJson, "utf-8");
    obGlobal.obErori = JSON.parse(continut);

    const caleBaza = obGlobal.obErori.cale_baza || "";
    const errDefault = obGlobal.obErori.eroare_default;

    if (errDefault && errDefault.imagine) {
        errDefault.imagine = path.posix.join(caleBaza, errDefault.imagine);
    }

    if (Array.isArray(obGlobal.obErori.info_erori)) {
        for (const eroare of obGlobal.obErori.info_erori) {
            if (eroare.imagine) {
                eroare.imagine = path.posix.join(caleBaza, eroare.imagine);
            }
        }
    }
}

initErori();

function afisareEroare(res, identificator, titlu, text, imagine) {
    if (!obGlobal || !obGlobal.obErori) {
        const codFallback = Number.isInteger(identificator) ? identificator : 500;
        return res
            .status(codFallback)
            .send(`<h1>${codFallback} - ${titlu || "Eroare"}</h1><p>${text || "Eroare la incarcarea erorilor."}</p>`);
    }

    let eroare = null;
    if (typeof identificator !== "undefined" && identificator !== null) {
        eroare = obGlobal.obErori.info_erori.find(function (elem) {
            return elem.identificator === identificator;
        });
    }

    let codStatus = 500;
    if (eroare) {
        codStatus = eroare.status ? identificator : 200;
    } else {
        eroare = obGlobal.obErori.eroare_default;
        codStatus = 500;
    }

    const titluCustom = titlu ?? eroare.titlu;
    const textCustom = text ?? eroare.text;
    const imagineCustom = imagine ?? eroare.imagine;

    res.status(codStatus).render("pagini/eroare", {
        titlu: titluCustom,
        text: textCustom,
        imagine: imagineCustom
    });
}

app.get(["/", "/index", "/home"], (req, res) => {
    res.render("pagini/index", {
        ip: req.ip
    });
});

app.get("/favicon.ico", (req, res) => {
    res.sendFile(path.join(__dirname, "resurse", "ico", "favicon", "favicon.ico"));
});



// app.get("/test-eroare", (req, res) => {
//   // ia eroare_default, dar suprascrie titlul din argument
//   afisareEroare(res, undefined, "Titlu suprascris pe default");
// });

// app.get("/test-eroare-404-custom", (req, res) => {
//   //ia text si imagine din JSON, dar suprascrie titlul
//   afisareEroare(res, 404, "Titlu custom 404");
// });


app.get("/{*pagina}", function (req, res) {
    const ext = path.extname(req.path);

    if (ext === ".ejs") {
        return afisareEroare(res, 400);
    }

    if (req.path.startsWith("/resurse") && ext === "") {
        return afisareEroare(res, 403);
    }

    if (ext !== "") {
        return afisareEroare(res, 404);
    }

    const pagina = req.path === "/" ? "/index" : req.path;

    res.render("pagini" + pagina, { ip: req.ip }, function (err, rezRandare) {
        if (err) {
            if (
                err.message.startsWith("Failed to lookup view") ||
                err.message.startsWith("Cannot find module")
            ) {
                return afisareEroare(res, 404);
            }
            console.error("Eroare randare EJS:", err);
            return afisareEroare(res);
        }

        res.send(rezRandare);
    });
});

app.listen(port, () => {
    console.log(`Serverul ruleaza la http://localhost:${port}`);
});