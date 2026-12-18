const express = require("express");
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const sass = require("sass");

const app = express();
const port = 8080;

const ZILE_SAPTAMANA = [
  "duminica",
  "luni",
  "marti",
  "miercuri",
  "joi",
  "vineri",
  "sambata"
];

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

const { compileazaToateScss, urmaresteScss } = require("./compilare-scss");

const obGlobal = {
    obErori: null,
    folderScss: path.join(__dirname, "resurse", "scss"),
    folderCss:path.join(__dirname, "resurse", "css"),
    folderBackup: path.join(__dirname, "backup")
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

const caleGalerieJson = path.join(__dirname, "resurse", "json", "galerie.json");

app.get(["/", "/index", "/home"], async (req, res) => {
    try {
        const galerie = await pregatesteGalerie(caleGalerieJson);
    res.render("pagini/index", {
        ip: req.ip,
        galerie
    });
} catch (err){
    console.error("Eroare la incarcarea galeriei" , err);
    afisareEroare(res, 500);
}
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


app.get("/{*pagina}", async function (req, res) {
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
   
    let galerie = { caleGalerie: "/resurse/imagini/galerie", imagini: [] };
  try {
    galerie = await pregatesteGalerie(caleGalerieJson);
  } catch (err) {
    console.error("Eroare la incarcarea galeriei:", err);
  }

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

// galerie statica

function esteInIntervalZile(intervaleZile, indexZiCurenta) {
  if (!Array.isArray(intervaleZile)) return false;

  return intervaleZile.some((pereche) => {
    if (!Array.isArray(pereche) || pereche.length !== 2) return false;
    const start = ZILE_SAPTAMANA.indexOf(String(pereche[0]).toLowerCase().trim());
    const end = ZILE_SAPTAMANA.indexOf(String(pereche[1]).toLowerCase().trim());
    if (start === -1 || end === -1) return false;


    if (start <= end) {
      return indexZiCurenta >= start && indexZiCurenta <= end;
    }
    

    return indexZiCurenta >= start || indexZiCurenta <= end;
  });
}

async function pregatesteGalerie(caleJson) {
  const raw = await fs.promises.readFile(caleJson, "utf8");
  const dateGalerie = JSON.parse(raw);

  const ziCurentaIndex = new Date().getDay();
  let selectate = (dateGalerie.imagini || []).filter((img) =>
    esteInIntervalZile(img.intervale_zile, ziCurentaIndex)
  );

  
  if (selectate.length % 2 !== 0) {
    selectate = selectate.slice(0, selectate.length - 1);
  }

 
  const caleRelativa = (dateGalerie.cale_galerie || "").replace(/^\/+/, "");
  const folderFizic = path.join(__dirname, caleRelativa);
  const folderMediu = path.join(folderFizic, "mediu");
  const folderMic = path.join(folderFizic, "mic");

  await fs.promises.mkdir(folderMediu, { recursive: true });
  await fs.promises.mkdir(folderMic, { recursive: true });

  const imaginiProcesate = await Promise.all(
    selectate.map(async (img) => {
      const sursaFisier = path.join(folderFizic, img.fisier_imagine);
      const outMediu = path.join(folderMediu, img.fisier_imagine);
      const outMic = path.join(folderMic, img.fisier_imagine);

      if (fs.existsSync(sursaFisier)) {
        if (!fs.existsSync(outMediu)) {
          await sharp(sursaFisier).resize({ width: 320 }).toFile(outMediu);
        }
        if (!fs.existsSync(outMic)) {
          await sharp(sursaFisier).resize({ width: 220 }).toFile(outMic);
        }
      }

      return {
        ...img,
        altText:
          img.continut_alternativ && String(img.continut_alternativ).trim() !== ""
            ? img.continut_alternativ
            : img.nume_poza
      };
    })
  );

  return {
    caleGalerie: dateGalerie.cale_galerie,
    imagini: imaginiProcesate
  };
}

compileazaToateScss(obGlobal);
urmaresteScss(obGlobal);

app.listen(port, () => {
    console.log(`Serverul ruleaza la http://localhost:${port}`);
});