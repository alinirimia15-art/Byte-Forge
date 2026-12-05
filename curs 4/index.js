const express= require("express");
const path= require("path");
const fs=require("fs");
const sharp=require("sharp");
const sass=require("sass");
const pg = require("pg");



app = express()




client=new pg.Client({
    database:"id_2026_2027",
    user:"irina",
    password:"irina",
    host:"localhost",
    port:5433 //5432
})

client.connect()
client.query("select * from prajituri", function(err, rez){
    if (err){
        console.log("Eroare", err)
    }
    else{
        console.log(rez)
    }
})




app.set("view engine", "ejs")

console.log("Folder index.js", __dirname);
console.log("Folder curent (de lucru)", process.cwd());
console.log("Cale fisier", __filename);

obGlobal={
    obErori:null,
    obImagini:null,
    folderScss: path.join(__dirname,"resurse/scss"),
    folderCss: path.join(__dirname,"resurse/css"),
    folderBackup: path.join(__dirname,"backup"),
}



vect_foldere=["temp", "backup", "logs","poze_uploadate"]
for (let folder of vect_foldere ){
    let caleFolder=path.join(__dirname,folder)
    if (! fs.existsSync(caleFolder)){
        fs.mkdirSync(caleFolder);
    }
}

app.use("/resurse",express.static(path.join(__dirname,"resurse")))


// app.get("/", function(req, res){
//     res.send("<h1 style='color:red'>Hello world</h1><p>ceva</p>")
// })


app.use(["/", "/index", "/home", "/acasa"], function(req, res){
    
    res.render("pagini/index", {ip: req.ip, galerie: obGlobal.obImagini.imagini });

})

app.use("/dist",express.static(path.join(__dirname,"node_modules/bootstrap/dist")))


// app.get("/despre", function(req, res){
//     res.render("pagini/despre")
// })


app.get("/pagina", function(req, res){
    res.sendFile(path.join(__dirname,"index.html"))
})

app.get("/favicon.ico", function(req, res){
    res.sendFile(path.join(__dirname, "resurse/imagini/favicon/favicon.ico"))
})




// obiect={
//     prop1:"ceva",
//     xyz:100
// }
// console.log(obiect.xyz)

// app.get("/suma/:a/:b", function(req, res){
//     console.log(req.params.a)
//     console.log(req.params.b)
//     var c=parseInt(req.params.a)+parseInt(req.params.b)
//     res.send("<p>"+c+"</p>")
// })




// v=[10, 20, 30]
// for (let i=0; i< v.length; i++){
//     console.log(v[i])
// }


// for (let elem of v){
//     console.log(elem)
// }



function initErori(){
    let continut = fs.readFileSync(path.join(__dirname,"resurse/json/erori.json")).toString("utf-8");
    //console.log(continut)
    obGlobal.obErori=JSON.parse(continut)
    // console.log(obGlobal.obErori)
    let err_default=obGlobal.obErori.eroare_default
    err_default.imagine=path.join(obGlobal.obErori.cale_baza, err_default.imagine)
    for (let eroare of obGlobal.obErori.info_erori){
        eroare.imagine=path.join(obGlobal.obErori.cale_baza, eroare.imagine)
    }
    // console.log(obGlobal.obErori)

}

initErori()


function initImagini(){
    var continut= fs.readFileSync(path.join(__dirname,"resurse/json/galerie.json")).toString("utf-8");

    obGlobal.obImagini=JSON.parse(continut);
    let vImagini=obGlobal.obImagini.imagini;

    let caleAbs=path.join(__dirname,obGlobal.obImagini.cale_galerie);
    let caleAbsMediu=path.join(__dirname,obGlobal.obImagini.cale_galerie, "mediu");
    if (!fs.existsSync(caleAbsMediu))
        fs.mkdirSync(caleAbsMediu);

    //for (let i=0; i< vErori.length; i++ )
    for (let imag of vImagini){
        [numeFis, ext]=imag.fisier.split("."); //"ceva.png" -> ["ceva", "png"]
        let caleFisAbs=path.join(caleAbs,imag.fisier);
        let caleFisMediuAbs=path.join(caleAbsMediu, numeFis+".webp");
        sharp(caleFisAbs).resize(300).toFile(caleFisMediuAbs);
        imag.fisier_mediu=path.join("/", obGlobal.obImagini.cale_galerie, "mediu",numeFis+".webp" )
        imag.fisier=path.join("/", obGlobal.obImagini.cale_galerie, imag.fisier )
        
    }
    // console.log(obGlobal.obImagini)
}
initImagini();




function afisareEroare(res, identificator, titlu, text, imagine){
    let eroare= obGlobal.obErori.info_erori.find(function(elem){ 
                        return elem.identificator==identificator
                    });
    if(eroare){
        if(eroare.status)
            res.status(identificator)
    }
    else{
        eroare=obGlobal.obErori.eroare_default
    }
    var titluCustom=titlu || eroare.titlu;
    var textCustom=text || eroare.text;
    var imagineCustom=imagine || eroare.imagine;
    res.render("pagini/eroare", { //transmit obiectul locals
        titlu: titluCustom,
        text: textCustom,
        imagine: imagineCustom
})

}









// select * from unnest(enum_range(null::categ_prajitura))
// app.get("/produse", function(req, res){
//     let clauzaWhere=""
//     if (req.query.tip)
//         clauzaWhere=`where tip_produs='${req.query.tip}'`
//     client.query(`select * from prajituri ${clauzaWhere}`, function(err, rez){
//         if (err){
//             console.log("Eroare", err)
//             afisareEroare(res,2)
//         }
//         else{
//             client.query("select * from unnest(enum_range(null::categ_prajitura))", function(err, rezOptiuni){
//                 if (err){
//                     afisareEroare(res,2)
//                 }
//                 else{
//                     res.render("pagini/produse",{
//                         produse:rez.rows,
//                         optiuni:rezOptiuni.rows
//                     })
//                 }
//             })
            
//         }
//     })
// })


// app.get("/produs/:id", function(req, res){
//     client.query(`select * from prajituri where id=${req.params.id}`, function(err, rez){
//     if (err){
//         console.log("Eroare", err)
//         afisareEroare(res,2)
//     }
//     else{
//         if (rez.rowCount==0){
//             afisareEroare(res,404,"Produs inexistent")
//         }
//         else{
            
//             res.render("pagini/produs",{
//                 prod:rez.rows[0],
//             })
//         }
        
//     }
// })
// })











function compileazaScss(caleScss, caleCss){
    // console.log("cale:",caleCss);
    if(!caleCss){

        let numeFisExt=path.basename(caleScss); // "folder1/folder2/a.scss" -> "a.scss"
        let numeFis=numeFisExt.split(".")[0]   /// "a.scss"  -> ["a","scss"]
        caleCss=numeFis+".css"; // output: a.css
    }
    
    if (!path.isAbsolute(caleScss))
        caleScss=path.join(obGlobal.folderScss,caleScss )
    if (!path.isAbsolute(caleCss))
        caleCss=path.join(obGlobal.folderCss,caleCss )
    

    let caleBackup=path.join(obGlobal.folderBackup, "resurse/css");
    if (!fs.existsSync(caleBackup)) {
        fs.mkdirSync(caleBackup,{recursive:true})
    }
    
    // la acest punct avem cai absolute in caleScss si  caleCss

    let numeFisCss=path.basename(caleCss);
    if (fs.existsSync(caleCss)){
        fs.copyFileSync(caleCss, path.join(obGlobal.folderBackup, "resurse/css",numeFisCss ))// +(new Date()).getTime()
    }
    rez=sass.compile(caleScss, {"sourceMap":true});
    fs.writeFileSync(caleCss,rez.css)
    // console.log("Compilare SCSS",rez);
}
//compileazaScss("a.scss");

//la pornirea serverului
vFisiere=fs.readdirSync(obGlobal.folderScss);
for( let numeFis of vFisiere ){
    if (path.extname(numeFis)==".scss"){
        compileazaScss(numeFis);
    }
}


fs.watch(obGlobal.folderScss, function(eveniment, numeFis){
    // console.log(eveniment, numeFis);
    if (eveniment=="change" || eveniment=="rename"){
        let caleCompleta=path.join(obGlobal.folderScss, numeFis);
        if (fs.existsSync(caleCompleta)){
            compileazaScss(caleCompleta);
        }
    }
})




app.get("/*pagina", function(req, res){
    console.log(req.url); // /ceva.ejs
    if (path.extname(req.url)==".ejs"){
        afisareEroare(res, 400);        
    }
    else if (req.url.startsWith("/resurse") && path.extname(req.url)==""){
        afisareEroare(res, 403); 
    }
    else{
        // console.log("Extensia:", path.extname(req.url))
        // console.log("Parsare:", path.parse(req.url))
        try{
            res.render("pagini"+req.url, function(err, rezRandare ){

                if (err){
                    if(err.message.startsWith("Failed to lookup view")){
                        afisareEroare(res, 404)
                    }
                    else{
                        afisareEroare(res);
                    }
                }
                else{
                    console.log("Succes:",rezRandare);
                    res.send(rezRandare);
                }
                
            });
        }
        catch (err){
            console.log("Nu s-a gasit fisierul ", req.url)
            if (err.message.startsWith("Cannot find module")){
                    afisareEroare(res, 404)

                }
            else{
                afisareEroare(res)
            }
        }
    }


})

app.listen(8080)
console.log("Functioneaza")