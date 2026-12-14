// ------------------------------------
// MODULY
// ------------------------------------ 
const Popup = await $arcgis.import("@arcgis/core/widgets/Popup.js");
const WebMap = await $arcgis.import("@arcgis/core/WebMap.js");
const MapView = await $arcgis.import("@arcgis/core/views/MapView.js");
const reactiveUtils = await $arcgis.import("@arcgis/core/core/reactiveUtils.js");
const Expand = await $arcgis.import("@arcgis/core/widgets/Expand.js");
const Home = await $arcgis.import("@arcgis/core/widgets/Home.js");
const Locate = await $arcgis.import("@arcgis/core/widgets/Locate.js");
const LocalBasemapsSource = await $arcgis.import("@arcgis/core/widgets/BasemapGallery/support/LocalBasemapsSource.js");
const Basemap = await $arcgis.import("@arcgis/core/Basemap.js");
const BasemapGallery = await $arcgis.import("@arcgis/core/widgets/BasemapGallery.js");
const Search = await $arcgis.import("@arcgis/core/widgets/Search.js");
const FeatureLayer = await $arcgis.import("@arcgis/core/layers/FeatureLayer.js");
const Graphic = await $arcgis.import("@arcgis/core/Graphic.js");
const GraphicsLayer = await $arcgis.import("@arcgis/core/layers/GraphicsLayer.js");
const FeatureFilter = await $arcgis.import("@arcgis/core/layers/support/FeatureFilter.js");
const FeatureEffect = await $arcgis.import("@arcgis/core/layers/support/FeatureEffect.js");


// ------------------------------------
// GLOBÁLNÍ NASTAVENÍ
// ------------------------------------ 
// URL parametry
const url = new URL(window.location.href);
let stopParam = url.searchParams.get('stop');

// Globální proměnné
let polohaLrs;
let zastavkyLr;
let trasyLr;
let trasyHighlightLr;
let trasySelectionVersion = 0;
let odjezdyLr;
let noDataInfoWasClosed = false;

// Popups
// Poloha vozidel
const polohaPopupTitle = `
  <span class="popup-poloha popup-vehicle popup-{TYP_VOZIDLA}"></span>
  Linka {LINKA} 
  <span class="popup-poloha popup-direction">(směr {CILOVA_ZASTAVKA_NAME})</span>
`
const polohaPopupContentEl = document.createElement("div");
polohaPopupContentEl.innerHTML = `
  <div class="popup-poloha">
    <div class="popup-poloha-badges">
      <div id="popup-poloha-zpozdeni" class="popup-poloha-delay"></div>
      <div id="popup-poloha-stav" class="popup-poloha-state"></div>
    </div>
    <div class="popup-poloha-stop">
      <span class="popup-poloha-icon popup-poloha-stop-icon icon-zastavka"></span>
      <div>
        <div class="popup-poloha-stop-label">Poslední projetá zastávka</div>
        <div id="popup-poloha-zastavka" class="popup-poloha-stop-name"></div>
      </div>
    </div>
    ${config.jizdniRadyUrl ? `
    <a class="popup-poloha-link" href="${config.jizdniRadyUrl}" target="_blank" rel="noopener">
      <span class="popup-poloha-icon icon-jizdni-rady"></span>
      <span>Jízdní řády</span>
      <span class="popup-poloha-icon popup-poloha-link-ext icon-externi-odkaz"></span>
    </a>` : ""}
  </div>
`;
const popupPolohaZpozdeni = polohaPopupContentEl.querySelector("#popup-poloha-zpozdeni");
const popupPolohaStav = polohaPopupContentEl.querySelector("#popup-poloha-stav");
const popupPolohaZastavka = polohaPopupContentEl.querySelector("#popup-poloha-zastavka");

// CSS třídy ikon stavu jízdy (SVG soubory ve složce images, viz jihlava-theme.css)
const polohaStavIconClasses = {
  "Jízda mezi zastávkami": "icon-stav-jizda",
  "V zastávce": "icon-zastavka",
  "Čekání před jízdou": "icon-stav-cekani",
  "Jízda na 1. zastávku": "icon-stav-prvni-zastavka",
  default: "icon-stav-ostatni"
};

// Zastávky
const zastavkyPopupTitle = `
  Zastávka {${config.zastavkaNazevField}} <div class="popup-zastavky popup-title-smer">směr {${config.zastavkaSmerNazevField}}</div>
`
const zastavkyPopupContentEl = document.createElement("div");
zastavkyPopupContentEl.innerHTML = `
  <div class="popup-zastavky">
    <div class="popup-zastavky-linky"></div>
    <table class="popup-zastavky-odjezdy">
      <thead>
        <tr>
          <th>Linka</th>
          <th>Cílová stanice</th>
          <th>Odjezd</th>
        </tr>
      </thead>
      <tbody id="popup-zastavky-odjezdy-rows">
      </tbody>
    </table>
    <div id="popup-zastavky-odjezdy-warning">${config.noOdjezdyText}</div>
  </div>
`;
const popupZastavkyOdjezdyTable = zastavkyPopupContentEl.querySelector(".popup-zastavky-odjezdy");
const popupZastavkyOdjezdyRows = zastavkyPopupContentEl.querySelector("#popup-zastavky-odjezdy-rows");
const popupZastavkyLinky = zastavkyPopupContentEl.querySelector(".popup-zastavky-linky");
const popupZastavkyOdjezdyWarning = zastavkyPopupContentEl.querySelector("#popup-zastavky-odjezdy-warning");


// ------------------------------------
// ZÁKLADNÍ KOMPONENTY APLIKACE
// ------------------------------------ 
document.querySelector(".title-container").innerHTML = config.headerTitle;
document.querySelector(".logo-container").innerHTML = 
  `<a href="${config.headerLink}" target="_blank">
    <img class="logo-image" src="images/header-logo-jihlava.svg" alt="logo">
  </a>`;
document.querySelector("title").innerText = config.headerTitle;

const noDataScreen = document.querySelector("#no-data-screen");
const noDataMessage = noDataScreen.querySelector(".no-data-message");
const noDataCloseBtn = noDataScreen.querySelector(".no-data-close");
noDataMessage.innerText = config.noDataText;
noDataCloseBtn.addEventListener("click", () => closeNoDataInfo());

// ------------------------------------
// ZÁKLADNÍ KOMPONENTY APLIKACE
// ------------------------------------ 
// Vrstva odjezdů
odjezdyLr = new FeatureLayer({
  url: config.zastavkoveOdjezdyLrUrl,
  outFields: ["*"]
});

// Webová mapa
const webmap = new WebMap({
  portalItem: {
    id: config.webmapId,
    portal: {
      url: config.portalUrl
    }    
  }
});

// Mapové view
const view = new MapView({
  container: "viewDiv",
  map: webmap,
  padding: {
    top: 55
  },
  popup: new Popup({
    hideSpinner: true,
    highlightEnabled: true,
    dockOptions: {
      position: "bottom-right",
      breakpoint: false
    },
    dockEnabled: true
  })
});

// Tlačítko Home
const homeWidget = new Home({
  view: view,
  label: "Výchozí zobrazení mapy"
});

// Lokalizace
const locateWidget = new Locate({
  view: view,  
  scale: 2500,
  label: "Najdi moji polohu",
});

// O aplikaci
const infoNode = document.createElement("div");
infoNode.style.padding = "10px";
infoNode.classList.add("esri-widget--panel", "esri-widget");
infoNode.innerHTML = config.infoWidgetContent;

const infoWidget = new Expand({
  content: infoNode, 
  view: view,
  expandTooltip: "O aplikaci",
  collapseTooltip: "Sbalit informace o aplikaci",
  group: "top-left",
  expandIcon: "question",
  mode: "auto",
  label: "O aplikaci",
});
/* 
  Bugfix JS API: Korektní zavření widgetu na mobilním rozlišení při kliku na křížek.
  Až toto bude v JS API vyřešeno eventListener lze odstranit.
*/
document.addEventListener("calcitePanelClose", () => {
  infoWidget.collapse();
});

// Vyhledávání zastávek
const zastavkySearchBtnNode = document.createElement("calcite-button");
const zastavkySearchNode = document.createElement("calcite-list");
zastavkySearchNode.setAttribute("filter-enabled", "");
zastavkySearchNode.filterProps = ["label"];
zastavkySearchNode.setAttribute("selection-mode", "single");
zastavkySearchNode.setAttribute("selection-appearance", "highlight");
const zastavkySearchFeatures = new Map();


zastavkySearchNode.style.display = "none";
zastavkySearchNode.id = "searchZastavka";
zastavkySearchBtnNode.innerText = "Hledat zastávku";
zastavkySearchBtnNode.id = "searchZastavkaBtn";
zastavkySearchBtnNode.setAttribute("icon-start", "magnifying-glass");

// Oblíbené zastávky
const FAVORITES_STORAGE_KEY = "jihlava-mhd-favorite-stops";
const favoriteStops = (() => {
  try {
    const stored = JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) || "[]");
    return new Set(Array.isArray(stored) ? stored : []);
  }
  catch {
    return new Set();
  }
})();

// Načítání widgetů
view.ui.add(zastavkySearchBtnNode, "manual", 0);
view.ui.add(homeWidget, "top-left", 0);
view.ui.add(locateWidget, "top-left", 1);
view.ui.add(infoWidget, "top-left", 2);
view.ui.add(zastavkySearchNode, "manual");


// ------------------------------------
// LOGIKA APLIKACE
// ------------------------------------ 
reactiveUtils.once(() => view.ready === true).then(async () => {
  // Breakpoints (popups position, header hidding)
  reactiveUtils.watch(
    () => view.widthBreakpoint,
    (breakpoint) => updateView(breakpoint),
    {initial: true}
  )

  // Loading screen
  // Přednačtení WebGL - zrychlení prvního načtení popup
  try {
    const popupLrs = [...config.polohaVozidelLrIds, config.zastavkyLrId].map((lrId) => webmap.findLayerById(lrId));
    const popupLrViews = await Promise.all(popupLrs.map((lr) => view.whenLayerView(lr)));
    await reactiveUtils.whenOnce(() => popupLrViews.every((lrView) => !lrView.updating));
    await view.hitTest({ x: view.width / 2, y: view.height / 2 }, { include: popupLrs });
  }
  catch (error) {
    console.warn("Nepodařilo se předpřipravit výběr prvků v mapě:", error);
  }
  finally {
    document.getElementById("loading-screen")?.remove();
  }

});

view.when(async() => {

  // Přístup k vrstvám
  polohaLrs = config.polohaVozidelLrIds.map((polohaLrId) => webmap.findLayerById(polohaLrId));
  zastavkyLr = webmap.findLayerById(config.zastavkyLrId);
  trasyLr = webmap.findLayerById(config.trasyLrId);

  // Nastavení vrstev
  polohaLrs.forEach((polohaLr) => {
    polohaLr.popupEnabled = true;
    polohaLr.popupTemplate = {};
    polohaLr.popupTemplate.overwriteActions = true;
    polohaLr.popupTemplate.outFields = ["*"];
    polohaLr.popupTemplate.title = polohaPopupTitle; 
    polohaLr.popupTemplate.content = updatePolohaPopup;
  });

  zastavkyLr.popupEnabled = true;
  zastavkyLr.popupTemplate = {};
  zastavkyLr.popupTemplate.overwriteActions = true;
  zastavkyLr.popupTemplate.outFields = ["*"];
  zastavkyLr.popupTemplate.title = zastavkyPopupTitle; 
  zastavkyLr.popupTemplate.content = updateZastavkyPopup;

  // Načtení zastávek do vyhledávacího seznamu
  await loadZastavkySearch();

  // URL parametry
  if (stopParam) {
    try {
      const stopId = stopParam.split("-")?.[0];
      const postId = stopParam.split("-")?.[1];
      const stopExpr = 
        `${config.zastavkaIdField} = ${stopId} AND ${config.zastavkaSmerIdField} = ${postId}` || null;
      const stopQuery = {outFields: ["*"], returnGeometry: true, where: stopExpr};

      const stopFeatures = await zastavkyLr.queryFeatures(stopQuery);
      const existFeature = stopFeatures.features.length > 0 ? true : false;
      if (existFeature) {
        view.popup.open({features: stopFeatures.features});
        view.goTo({target: stopFeatures.features, scale: 1000});
      }
    }
    catch {
      console.log("Nepodařilo se získat data o zastávkových odjezdech dle zadaného URL parametru");
    }    
  }

})

reactiveUtils.watch(
  () => [view.updating, view.popup?.selectedFeature],
  async ([updating, selectedFeature]) => {
    if (!updating && isPolohaFeature(selectedFeature)) {
      await updatePolohaPopup(selectedFeature);
    }
    if (!updating && selectedFeature?.layer?.id === zastavkyLr.id) {
      await updateZastavkyPopup(selectedFeature);
    }
  }
);

reactiveUtils.watch(
  () => [view.popup?.selectedFeature],
  async ([selectedFeature]) => {
    if (selectedFeature?.layer?.id === zastavkyLr.id) {
      createLinesBarInZastavkyPopup(selectedFeature);
    }
  }
);

reactiveUtils.watch(
  () => [view.popup?.selectedFeature, view.popup?.visible],
  async ([selectedFeature, popupIsVisible]) => {
    await filterTrasa(popupIsVisible && isPolohaFeature(selectedFeature) ? selectedFeature : null);
  }
);

reactiveUtils.watch(
  () => [view.popup?.selectedFeature, view.popup?.visible],
  async ([selectedFeature, popupIsVisible]) => {
    if (selectedFeature?.layer?.id === zastavkyLr.id) {
      setStopUrlParameter(selectedFeature);
    }
    if (!popupIsVisible || selectedFeature?.layer?.id !== zastavkyLr.id) {
      setStopUrlParameter(null);
    }
  }
);

reactiveUtils.watch(
  () => [view.updating],
  async ([updating]) => {
    if (!updating) {
      if (config.noDataInfoEnable === true && isTimeInRange(config.noDataInfoFrom, config.noDataInfoTo)) {
        const polohaCounts = await Promise.all(polohaLrs.map(async (polohaLr) => {
          try {
            return await polohaLr.queryFeatureCount();
          }
          catch {
            return 0;
          }
        }));
        const polohaCount = polohaCounts.reduce((count, layerCount) => count + layerCount, 0);
        if (polohaCount < 1 && (noDataScreen.style.display === "none" || noDataScreen.style.display === "") && noDataInfoWasClosed === false) {
          noDataScreen.style.display = "flex";
        }
        if (polohaCount > 0 && noDataScreen.style.display === "flex") {
          noDataScreen.style.display = "none"
        }
      }
    }
  }
);

zastavkySearchBtnNode.addEventListener("click", () => {
  const isOpen = zastavkySearchNode.style.display !== "none";
  if (!isOpen) {
    sortZastavkySearchItems();
    zastavkySearchNode.setFocus();
  }
  zastavkySearchNode.style.display = isOpen ? "none" : "block";
  zastavkySearchBtnNode.iconStart = isOpen ? "magnifying-glass" : "x";
});

zastavkySearchNode.addEventListener("calciteListChange", async (event) => {
  const selectedItem = event.target.selectedItems?.[0];
  if (!selectedItem) return;

  const feature = zastavkySearchFeatures.get(String(selectedItem.value));
  if (!feature) return;

  zastavkySearchNode.style.display = "none";
  zastavkySearchBtnNode.iconStart = "magnifying-glass";
  selectedItem.selected = false;
  zastavkySearchNode.filterText = "";

  try {
    await view.goTo({ target: feature, scale: 1000 });
    view.popup.open({ features: [feature], location: feature.geometry });
  }
  catch (error) {
    if (error.name !== "AbortError") console.error("Nepodařilo se přiblížit na zastávku:", error);
  }
});


// ------------------------------------
// FUNKCE
// ------------------------------------
// Uložení oblíbených zastávek do localStorage
const saveFavoriteStops = () => {
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...favoriteStops]));
};

// Aktualizace ikony oblíbených (v seznamu hledání i popupu)
const updateFavoriteAction = (action, stopKey) => {
  const isFavorite = favoriteStops.has(stopKey);

  action.icon = isFavorite ? "star-f" : "star";
  action.classList.toggle("favourite", isFavorite);

  // Barva hvězdičky v popupu pouze při zařazení do oblíbených
  if (action.classList.contains("popup-zastavky-favorite")) {
    action.classList.toggle("popup-zastavky-favourite", isFavorite);
  }

  action.text = isFavorite ? "Odebrat z oblíbených" : "Přidat do oblíbených";

  action.title = action.text;
};

// Synchronizace hvězdiček mezi seznamem hledání a popup
const refreshFavoriteActions = (stopKey) => {
  const listItem = [...zastavkySearchNode.children]
    .find((item) => item.tagName.toLowerCase() === "calcite-list-item" && String(item.value) === stopKey);
  const listAction = listItem?.querySelector('calcite-action[slot="actions-end"]');
  if (listAction) updateFavoriteAction(listAction, stopKey);

  const popupAction = popupZastavkyLinky.querySelector("calcite-action.popup-zastavky-favorite");
  if (popupAction?.dataset.stopKey === stopKey) {
    updateFavoriteAction(popupAction, stopKey);
  }
};

// Přidání/odebrání oblíbené zastávky (seznam hledání i popup)
const toggleFavoriteStop = (stopKey) => {
  if (favoriteStops.has(stopKey)) {
    favoriteStops.delete(stopKey);
  }
  else {
    favoriteStops.add(stopKey);
  }

  try {
    saveFavoriteStops();
  }
  catch (error) {
    console.warn("Nepodařilo se uložit oblíbené zastávky:", error);
  }

  refreshFavoriteActions(stopKey);
};

// Řazení zastávek v seznamu
const sortZastavkySearchItems = () => {
  const items = [...zastavkySearchNode.children].filter(
    (el) => el.tagName.toLowerCase() === "calcite-list-item"
  );

  items.sort((a, b) => {
    const aFavorite = favoriteStops.has(String(a.value));
    const bFavorite = favoriteStops.has(String(b.value));

    if (aFavorite !== bFavorite) {
      return aFavorite ? -1 : 1;
    }

    return (
      a.label.localeCompare(b.label, "cs") ||
      a.description.localeCompare(b.description, "cs")
    );
  });

  zastavkySearchNode.append(...items);
};

// Načtení všech zastávek ze služby (včetně překročení maxRecordCount)
async function loadZastavkySearch() {
  zastavkySearchNode.loading = true;
  try {
    await zastavkyLr.load();
    const excludedStops = "('" + config.zastavkaSmerValuesToExcludeFromSearch.join("','") + "')";
    const objectIds = await zastavkyLr.queryObjectIds({ where: `${config.zastavkaSmerNazevField} not in ${excludedStops}` });
    if (!objectIds?.length) return;

    const features = [];
    const pageSize = 200;
    for (let i = 0; i < objectIds.length; i += pageSize) {
      const result = await zastavkyLr.queryFeatures({
        objectIds: objectIds.slice(i, i + pageSize),
        outFields: ["*"],
        returnGeometry: true
      });
      features.push(...result.features);
    }

    features.sort((a, b) => String(a.attributes[config.zastavkaNazevField] ?? "")
      .localeCompare(String(b.attributes[config.zastavkaNazevField] ?? ""), "cs"));

    const fragment = document.createDocumentFragment();
    for (const feature of features) {
      const stopId = feature.attributes[config.zastavkaIdField];
      const smerId = feature.attributes[config.zastavkaSmerIdField];
      const stopKey = `${stopId}-${smerId}`;
      zastavkySearchFeatures.set(stopKey, feature);

      const item = document.createElement("calcite-list-item");
      item.label = String(feature.attributes[config.zastavkaNazevField] ?? "Bez názvu");
      item.description = String("Směr " + feature.attributes[config.zastavkaSmerNazevField] ?? "");
      item.value = stopKey;

      const favoriteAction = document.createElement("calcite-action");
      favoriteAction.slot = "actions-end";

      updateFavoriteAction(favoriteAction, stopKey);

      favoriteAction.addEventListener("click", (event) => {
        event.stopPropagation();
        toggleFavoriteStop(stopKey);
      });

      item.appendChild(favoriteAction);
      fragment.appendChild(item);
    }

    zastavkySearchNode.replaceChildren(fragment);
    sortZastavkySearchItems();
  }
  catch (error) {
    console.error("Nepodařilo se načíst seznam zastávek:", error);
  }
  finally {
    zastavkySearchNode.loading = false;
  }
}

// Update popup polohy
const updatePolohaPopup = async (feature) => {
  const featureAtt = feature.attributes || feature.graphic.attributes;
  const featureLr = feature.layer || feature.graphic.layer;

  const query = {
    returnGeometry: false,
    where: `${featureLr.objectIdField} = ${featureAtt[featureLr.objectIdField]}`
  }
  
  let selectedFeatures;
  try {
    selectedFeatures = await featureLr.queryFeatures(query);
  }
  catch {
    console.log("Chyba dotazu na jízdní data");
  }

  if (selectedFeatures.features.length > 0) {
    
    const selectedFeatureAtt = selectedFeatures.features[0].attributes;
 
    const zpozdeniAtt = selectedFeatureAtt.ZPOZDENI_MIN;
    const stavAtt = selectedFeatureAtt.STAV_JIZDY;
    const zastavkaAtt = selectedFeatureAtt.POSLEDNI_ZASTAVKA_NAME;

    // Zpoždění
    const zpozdeni = Number(zpozdeniAtt);
    if (zpozdeniAtt === null || zpozdeniAtt === undefined || Number.isNaN(zpozdeni)) {
      popupPolohaZpozdeni.style.display = "none";
    }
    else {
      let delayClass;
      if (zpozdeni <= 0) { delayClass = "delay-none"; }
      else if (zpozdeni <= 1) { delayClass = "delay-low"; }
      else if (zpozdeni < 5) { delayClass = "delay-mid"; }
      else { delayClass = "delay-high"; }

      const delayText = zpozdeni <= 0 ? "Bez zpoždění" : `Zpoždění +${zpozdeni} min`;
      const delayIconClass = zpozdeni <= 0 ? "icon-bez-zpozdeni" : "icon-zpozdeni";

      popupPolohaZpozdeni.className = `popup-poloha-delay ${delayClass}`;
      popupPolohaZpozdeni.innerHTML = `<span class="popup-poloha-icon ${delayIconClass}"></span><span>${delayText}</span>`;
      popupPolohaZpozdeni.style.display = "";
    }

    // Stav jízdy
    if (stavAtt) {
      const stavIconClass = polohaStavIconClasses[stavAtt] || polohaStavIconClasses.default;
      popupPolohaStav.innerHTML = `<span class="popup-poloha-icon ${stavIconClass}"></span><span>${stavAtt}</span>`;
      popupPolohaStav.style.display = "";
    }
    else {
      popupPolohaStav.style.display = "none";
    }

    // Poslední projetá zastávka
    popupPolohaZastavka.innerHTML = zastavkaAtt ?? "–";
  }

  return(polohaPopupContentEl);
}

// Kontrola, zda prvek pochází z některé vrstvy polohy vozidel
const isPolohaFeature = (feature) => {
  return polohaLrs?.some((polohaLr) => feature?.layer?.id === polohaLr.id);
}

// Vytvoření seznamu linek v popup zastávek
const createLinesBarInZastavkyPopup = (feature) => {
  const linesFiels = feature.attributes[config.zastavkaLinkyField];
  const bezbarierFiels = feature.attributes[config.zastavkaBezbarField];

  popupZastavkyLinky.innerHTML = "";

  let newHtml = "";

  if (bezbarierFiels === "Ano") {
    newHtml = `<div class="zastavky-bezbar"></div>`
  }
  if (linesFiels) {
    const linesArr = linesFiels.split(" ");
    linesArr.forEach((line) => {
      newHtml = newHtml + `<div class="zastavky-line">${line}</div>`
    })
  }

  popupZastavkyLinky.innerHTML = newHtml;

  // Přidat do oblíbených
  const stopId = feature.attributes[config.zastavkaIdField];
  const smerId = feature.attributes[config.zastavkaSmerIdField];
  const stopKey = `${stopId}-${smerId}`;

  const favoriteAction = document.createElement("calcite-action");
  favoriteAction.classList.add("popup-zastavky-favorite");
  favoriteAction.dataset.stopKey = stopKey;
  favoriteAction.scale = "s";

  updateFavoriteAction(favoriteAction, stopKey);

  favoriteAction.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleFavoriteStop(stopKey);
  });

  popupZastavkyLinky.appendChild(favoriteAction);
}

// Získání zastávkových odjezdů
const getZastavkyData = async (featureAtt) => {
  const query = {
    returnGeometry: false,
    where: `${config.searchOdjezdyField} = '${featureAtt[config.zastavkaIdField]}-${featureAtt[config.zastavkaSmerIdField]}'`
  }

  try {
    const data = await odjezdyLr.queryFeatures(query);
    return data;
  }
  catch {
    console.log("Chyba dotazu na zastávkové odjezdy");
    return "ERROR";
  }
}

// Update popup zastávek
const updateZastavkyPopup = async (feature) => {
  const featureAtt = feature.attributes || feature.graphic.attributes;

  const selectedFeatures = await getZastavkyData(featureAtt);
    
  popupZastavkyOdjezdyRows.innerHTML = null;
  let newHtml = "";

  if (selectedFeatures !== "ERROR" && selectedFeatures.features.length > 0) {
    if (popupZastavkyOdjezdyTable.style.display !== "table") { popupZastavkyOdjezdyTable.style.display = "table"; }
    if (popupZastavkyOdjezdyWarning.style.display !== "none") { popupZastavkyOdjezdyWarning.style.display = "none"; }
        
    selectedFeatures.features.forEach((feature) => {
      newHtml = newHtml + feature.attributes[config.odjezdyField];
    })
    
    popupZastavkyOdjezdyRows.innerHTML = newHtml;
  }
  else {
    popupZastavkyOdjezdyTable.style.display = "none";
    popupZastavkyOdjezdyWarning.style.display = "block";
  }

  return(zastavkyPopupContentEl);
}

// Zvýraznění trasy po identifikaci vozidla
const filterTrasa = async (feature) => {
  const selectionVersion = ++trasySelectionVersion;
  if (trasyHighlightLr) {
    trasyHighlightLr.parent.layers.remove(trasyHighlightLr);
    trasyHighlightLr.destroy();
    trasyHighlightLr = null;
  }
  if (!trasyLr) return;

  const linkaField = feature?.attributes?.[config.polohaLinkaField];
  const trasyLrView = await view.whenLayerView(trasyLr);
  if (selectionVersion !== trasySelectionVersion) return;
  trasyLrView.filter = null;

  if (linkaField != null && linkaField !== "") {
    const where = `trasa LIKE '%(${String(linkaField).replaceAll("'", "''")})%'`;
    const filter = new FeatureFilter({
      where,
    })
    trasyLrView.featureEffect = new FeatureEffect({
      filter,
      excludedEffect: "grayscale(100%) opacity(50%)"
    });

    const style = config.trasyActiveColorsAndSizes?.find(
      (item) => String(item.linka) === String(linkaField)
    );
    if (style) {
      await addTrasaGraphics(where, style, selectionVersion, trasyLrView);
    }
  }
  else {
    trasyLrView.featureEffect = null;
  }
}

// Grafická trasa nad původními trasami; načtení všech úseků i při limitu služby.
const addTrasaGraphics = async (where, style, selectionVersion, trasyLrView) => {
  try {
    const query = trasyLr.createQuery();
    query.where = query.where ? `(${query.where}) AND (${where})` : where;
    query.returnGeometry = true;
    query.outSpatialReference = view.spatialReference;
    const objectIds = await trasyLr.queryObjectIds(query);
    if (selectionVersion !== trasySelectionVersion || !objectIds?.length) return;

    const graphics = [];
    for (let i = 0; i < objectIds.length; i += 200) {
      query.objectIds = objectIds.slice(i, i + 200);
      const result = await trasyLr.queryFeatures(query);
      if (selectionVersion !== trasySelectionVersion) return;

      for (const feature of result.features) {
        if (feature.geometry?.type !== "polyline") continue;
        graphics.push(new Graphic({
          geometry: feature.geometry,
          symbol: {
            type: "simple-line",
            color: style.color,
            width: style.size
          }
        }));
      }
    }
    if (!graphics.length) return;

    trasyHighlightLr = new GraphicsLayer({
      title: "Trasa vybrané linky",
      graphics,
      popupEnabled: false,
      listMode: "hide",
      minScale: trasyLr.minScale,
      maxScale: trasyLr.maxScale
    });
    const layers = trasyLr.parent.layers;
    layers.add(trasyHighlightLr, layers.indexOf(trasyLr) + 1);

    // Skrytí původního průběhu trasy pod grafickou vrstvou
    trasyLrView.filter = new FeatureFilter({ where: `trasa IS NULL OR NOT (${where})` });
  }
  catch (error) {
    if (selectionVersion === trasySelectionVersion) {
      console.warn("Nepodařilo se načíst grafickou trasu linky:", error);
    }
  }
}

// Nastavení URL parametru zastávky
const setStopUrlParameter = (feature) => {
  if (feature) {
    const stopId = feature?.attributes?.[config.zastavkaIdField];
    const postId = feature?.attributes?.[config.zastavkaSmerIdField];
    const stopPostId = `${stopId}-${postId}`;
    url.searchParams.set("stop", stopPostId);
    window.history.replaceState({}, '', url.toString());
  }
  else {
    url.searchParams.delete('stop');
    window.history.replaceState({}, '', url.toString());
  }
}

// Zavření informačního okna při nedostupnosti dat
const closeNoDataInfo = () => {
  noDataInfoWasClosed = true;
  noDataScreen.style.display = "none";
}

// Kontrola, zda je aktuální čas v zadaném rozmezí (podporuje přechod přes půlnoc)
const isTimeInRange = (fromStr, toStr, date = new Date()) => {
  const toMinutes = s => {
    const [h, m = "0"] = s.split(":");
    return parseInt(h, 10) * 60 + parseInt(m, 10);
  };
  const from = toMinutes(fromStr);
  const to = toMinutes(toStr);
  const cur = date.getHours() * 60 + date.getMinutes();
  if (from <= to) return cur >= from && cur <= to;
  // rozmezí přechází přes půlnoc
   return cur >= from || cur <= to;
};

// Update layoutu při mobilním rozlišení
const updateView = (breakpoint) => {
  let header = true; 

  switch (breakpoint) {
    case "xsmall":
      header = true;
      view.popup.dockOptions.position = "bottom-center";
      break;
    case "small":
      header = true;
      view.popup.dockOptions.position = "bottom-right";
      break;
    case "medium":
      header = false;
      view.popup.dockOptions.position = "bottom-right";
      break;
    case "large":
      header = false;
      break;
    case "xlarge":
      header = false;
      break;
    default:
  }

  if (header) {
    document.querySelector("#title-bar").classList.add("invisible");
    view.padding = {
      top: 0
    };
  } else {
    document.querySelector("#title-bar").classList.remove("invisible");
    view.padding = {
      top: 55
    };
  }
}


    
