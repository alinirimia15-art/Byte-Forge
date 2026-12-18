const fs = require("fs");
const path = require("path");
const sass = require("sass");


function rezolvaCaleScss(caleScss, folderScss) {
    if (!caleScss) return null;
    return path.isAbsolute(caleScss)
        ? caleScss
        : path.join(folderScss, caleScss);
}

function rezolvaCaleCss(caleScssRezolvata, caleCss, folderCss) {
    const numeBaza = path.basename(caleScssRezolvata, path.extname(caleScssRezolvata)) + ".css";
    if (!caleCss || String(caleCss).trim() === "") {
        return path.join(folderCss, numeBaza);
    }
    return path.isAbsolute(caleCss)
        ? caleCss
        : path.join(folderCss, caleCss);
}

function copiazaInBackupCss(caleCss, folderBackup) {
    if (!fs.existsSync(caleCss)) return;

    const folderBackupCss = path.join(folderBackup, "resurse", "css");
    const destinatieBackup = path.join(folderBackupCss, path.basename(caleCss));

    try {
        fs.mkdirSync(folderBackupCss, { recursive: true });
        fs.copyFileSync(caleCss, destinatieBackup);
    } catch (err) {
        console.error(`Eroare la copierea backup-ului CSS (${caleCss} -> ${destinatieBackup}):`, err.message);
    }

}

function compileazaScss(caleScss, caleCss, obGlobal) {
    const sursaScss = rezolvaCaleScss(caleScss, obGlobal.folderScss);
    if (!sursaScss || !fs.existsSync(sursaScss)) {
        console.error("Fișierul SCSS nu există:", sursaScss);
        return;
    }

    const destinatieCss = rezolvaCaleCss(sursaScss, caleCss, obGlobal.folderCss);
    copiazaInBackupCss(destinatieCss, obGlobal.folderBackup);

    const caleNodeModules = path.join(__dirname, "node_modules");
    const caiBackupNodeModules = obGlobal.folderBackup
        ? path.join(obGlobal.folderBackup, "..", "node_modules")
        : null;

    const loadPaths = [
        obGlobal.folderScss,
        caleNodeModules,
        ...(caiBackupNodeModules ? [caiBackupNodeModules] : [])
    ];

    try {
        fs.mkdirSync(path.dirname(destinatieCss), { recursive: true });
        const rezultat = sass.compile(sursaScss, {
            style: "expanded",
            loadPaths
        });
        fs.writeFileSync(destinatieCss, rezultat.css, "utf8");
    } catch (err) {
        console.error(`Eroare la compilarea SCSS (${sursaScss}):`, err.message);
    }
}

function compileazaToateScss(obGlobal) {
    if (!fs.existsSync(obGlobal.folderScss)) {
        fs.mkdirSync(obGlobal.folderScss, { recursive: true });
        return;
    }

    const intrari = fs.readdirSync(obGlobal.folderScss, { withFileTypes: true });
    for (const intrare of intrari) {
        if (!intrare.isFile() || !intrare.name.endsWith(".scss") || intrare.name.startsWith("_")) {
            continue;
        }
        const caleScss = path.join(obGlobal.folderScss, intrare.name);
        const caleCss = path.join(obGlobal.folderCss, intrare.name.replace(/\.scss$/i, ".css"));
        compileazaScss(caleScss, caleCss, obGlobal);
    }
}


function urmaresteScss(obGlobal) {
    if (!fs.existsSync(obGlobal.folderScss)) return;

    const timere = new Map();

    fs.watch(obGlobal.folderScss, (eventType, filename) => {
        if (!filename || !filename.endsWith(".scss")) return;

        if (timere.has(filename)) clearTimeout(timere.get(filename));

        const timer = setTimeout(() => {
            timere.delete(filename);
            const caleCompleta = path.join(obGlobal.folderScss, filename);
            if (!fs.existsSync(caleCompleta)) return;

            if (filename.startsWith("_")) {
                compileazaToateScss(obGlobal);
            } else {
                const caleCss = path.join(obGlobal.folderCss, filename.replace(/\.scss$/i, ".css"));
                compileazaScss(caleCompleta, caleCss, obGlobal);
            }
        }, 150);

        timere.set(filename, timer);
    });
}

module.exports = {
    compileazaScss,
    compileazaToateScss,
    urmaresteScss
};
