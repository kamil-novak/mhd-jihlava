// -----------------------------------------------------------------------------------
// NASTAVENÍ MAPOVÉ APLIKACE 
// Vybraná nastavení lze provádět pomocí tohoto konfiguračního souboru (viz komentáře)
// Jiná nastavení je nutné provádět přímo v aplikaci
// -----------------------------------------------------------------------------------

const config = {
    
    // Text v horní liště mapové aplikace
    headerTitle: "Online mapa MHD v Jihlavě",
    
    // Text v horní liště mapové aplikace
    headerLink: "https://www.jihlava.cz/projekty-pro-verejnost/d-465410",

    // ID webové mapy
    webmapId: "c038c0a515ba4b508305677a2013838d",

    // Portal URL
    portalUrl: "https://mapy.jihlava-city.cz/portal",

    // ID vrstev polohy vozidel MHD (v rámci webové mapy)
    // Vrstvy musí mít shodné atributy a referencovat shodnou Feature službu
    polohaVozidelLrIds: ["199cfe80b98-layer-4", "4b0218bc9b03461ba8cfe40267497264", "56ded2afb55e4f8d95a082e0475d11a1"],

    // ID vrstvy zastávek MHD (v rámci webové mapy)
    zastavkyLrId: "19af80f47d5-layer-4",

    // ID vrstvy tras MHD (v rámci webové mapy)
    trasyLrId: "19af81068fc-layer-5",

    // Zvýraznění trasy vybraného vozidla specifickou barvou a šířkou:
    // V nastavení "linka" se uvádí hodnota atributu nastaveného v "polohaLinkaField" níže
    // Přes tento atribut se páruje barva a šířka trasy s požadovaným vozidlem
    // Color je barva a size šířka čáry v bodech
    // Neuvedené linky používají pouze výchozí filtraci bez grafické vrstvy
    trasyActiveColorsAndSizes: [
        {linka: "G", color: "#B52F1F", size: 6}, 
        {linka: "B", color: "#5E318D", size: 6}
    ],

    // URL tabulky zastávkových odjezdů (tabulka v rámci CDF Feature služby)
    // Př. https://mapy.jihlava-city.cz/server1/rest/services/mhdJihlavaZastavky/FeatureServer/0
    zastavkoveOdjezdyLrUrl: "https://mapy.jihlava-city.cz/server1/rest/services/CDF/mhdJihlavaZastavky/FeatureServer/0",

    // Pole pro hledání zastávkových odjezdů v tabulce definované v zastavkoveOdjezdyLrUrl
    searchOdjezdyField: "STOP_POST_ID",

    // Pole určující název linky ve vrstvách definovaných v polohaVozidelLrId
    polohaLinkaField: "LINKA",

    // Pole formátovaných zastávkových odjezdů v tabulce definované v zastavkoveOdjezdyLrUrl
    odjezdyField: "POPUP_ROW",

    // Pole určující ID zastávky ve vrstvě definované v zastavkyLrId
    zastavkaIdField: "elp_id",

    // Pole určující ID směru zastávky ve vrstvě definované v zastavkyLrId
    zastavkaSmerIdField: "elp_post",

    // Pole určující název směru zastávky ve vrstvě definované v zastavkyLrId
    zastavkaSmerNazevField: "smer",

    // Pole určující název zastávky ve vrstvě definované v zastavkyLrId
    zastavkaNazevField: "nazev",

    // Hodnoty v zastavkaSmerField, které vyloučí danou zastávku z vyhledávání
    // Z vyhledávání jsou rovněž vyloučeny zastávky, které mají zastavkaSmerField rovný null
    zastavkaSmerValuesToExcludeFromSearch: ["konečná"],

    // Pole určující bezbariérovost zastávky ve vrstvě definované v zastavkyLrId
    zastavkaBezbarField: "bezbar",

    // Pole se seznamem linek ve vrstvě definované v zastavkyLrId
    zastavkaLinkyField: "linky",

    // Odkaz na jízdní řády zobrazovaný v popup okně polohy vozidel (pevný odkaz pro všechny linky)
    jizdniRadyUrl: "https://www.dpmj.cz/jizdni-rady",

    // Text v případě, že nebyly identifikovány zastávkové odjezdy
    noOdjezdyText: "Pro tuto zastávku v tomto směru nebyly aktuálně nalezeny žádné zastávkové odjezdy.",

    // Obsah widgetu o aplikaci (HTML)
    infoWidgetContent: "<div class='about-widget'><h3>Online mapa MHD v Jihlavě</h3><div><h4>Autoři</h4><p><a href='https://jihlava.cz' target='_blank'>Statutární město Jihlava</a><br>odbor informatiky<br>gis@jihlava-city.cz<br>Verze 1.0.5</p></div></div>",

    // Zapnout automatické zobrazování informačního okna v situaci,
    // kdy server nevrací žádná data polohy vozidel
    noDataInfoEnable: true,

    // Časový interval, ve kterém informační okno při nedostupnosti dat polohy vozidel, zobrazovat.
    // Formát: 7:30, 21:35, 0:30 apod.
    noDataInfoFrom: "5:00",
    noDataInfoTo: "0:30",

    // Text upozornění, pokud server nevrací čádná data polohy vozidel
    noDataText: "Data aktuální polohy vozidel MHD nejsou momentálně dostupná. Omlouváme se."

};
