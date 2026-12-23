const searchBox = document.getElementById("searchbox");
const deckNamebox = document.getElementById("deckNamebox");
const grid = document.getElementById("pokmanGrid");
const addPKdeckbut = document.getElementById("addpkDeck");
const deckImportText = document.getElementById("deckImportText");
const deckGrid = document.getElementById("deckGrid");
const downloadPKdeckbut = document.getElementById("downloadpkDeck");


DECK_IMAGE_LIST = {}

DECK_CARD_DATA = {
    "deckname":"default",
    "cards": {}
}



function sleep(ms) { //TEMP
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function convertToJpg(blob) {
    const bitmap = await createImageBitmap(blob);

    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.drawImage(bitmap, 0, 0);

    bitmap.close();

    return new Promise((resolve, reject) => {
        canvas.toBlob(result => {
            if (!result) {
                reject(new Error("JPEG conversion failed"));
                return;
            }

            resolve(result);
        }, "image/jpeg", 0.95);
    });
}


function formatPokemonName(name) {
    return name.replace(/-(GX|EX|ex|BREAK)\b/gi, ' $1').replace("&#039;","'").replace("◇", "Prism").replace("é","e").replace("(","").replace(")",'').replace("’","'"); //pokemoncard.io uses -EX, -GX, tcgdex uses EX, GX
}

async function attemptPKdown(bodyText) {

    //wipe deck image list and card data
    DECK_IMAGE_LIST = {}

    DECK_CARD_DATA = {
        "deckname":"default",
        "cards": {}
    }

    let lines = bodyText.split("\n").slice(1);
    const filtered = lines.map(line => {
        const match = line.match(/^(\S+)\s+(.*?)\s+(\S+)$/);

        return match ? {
            count: match[1],
            cardName: formatPokemonName(match[2]),
            set_gen: match[3]
        } : null;
    });

    for (let i=0; i<filtered.length;i++) {
        data = filtered[i];
        var info = data.set_gen.split("-");
        const setId = info[0];
        const localId = info[1];
        if (data != null) {
            for (let i=0;i<data.count;i++) {
                let img_src = `https://images.pokemoncard.io/images/${setId}/${setId}-${localId}_hiresopt.jpg`
                newDeckCard(data.cardName+" "+data.set_gen, img_src);
            }
        }
    }

    console.log("imported deck")
}

addPKdeckbut.addEventListener("click", async () => {
    await attemptPKdown(deckImportText.value);
});

downloadPKdeckbut.addEventListener("click", async () => {
    await downloadDeckZip();
});


function getTotalCardCount() {
    return Object.values(DECK_CARD_DATA.cards)
        .reduce((total, quantity) => total + quantity, 0);
}


function updateDeckCardDataName() {
    if (deckNamebox.value === "") {
        DECK_CARD_DATA["deckname"] = "default";    
    }
    else {
        DECK_CARD_DATA["deckname"] = deckNamebox.value;
    }
    
    console.log(DECK_CARD_DATA["deckname"]);
}

function newDeckCard(name, url) {
    name=formatPokemonName(name);
    if (DECK_CARD_DATA["cards"][name] == undefined || DECK_CARD_DATA["cards"][name] == null) {
        DECK_CARD_DATA["cards"][name] = 1;
        DECK_IMAGE_LIST[name] = url;
    }
    else {
        DECK_CARD_DATA["cards"][name] ++;
    }

    displayCurrentDeck();
}

async function removeDeckCard(name) {
    name=formatPokemonName(name);
    if (DECK_CARD_DATA["cards"][name] != undefined || DECK_CARD_DATA["cards"][name] != null) {
        if (DECK_CARD_DATA["cards"][name] === 1) {
            delete DECK_CARD_DATA["cards"][name]
            delete DECK_IMAGE_LIST[name];
        }
        else {
            DECK_CARD_DATA["cards"][name] --;
        }
    }
    displayCurrentDeck();
}

async function fetchPokmon(cardName) {
    if (cardName == "") {
        return [];
    }
    //https://api.tcgdex.net/v2/en/cards?name=...
    const resp = await fetch(`https://api.tcgdex.net/v2/en/cards?name=${cardName.toLowerCase()}*`).catch(() => {
        console.log("something's up")
        return []; //on error return null
    });
    if (resp.ok) {
        const json = await resp.json();
        return json;
    }
    else {
        console.log("i got nothing");
        return [];
    }
}


searchBox.addEventListener("input", async () => {
    grid.innerHTML = "";
    const resp = await fetchPokmon(searchBox.value);
    var toDis = resp;
    if (searchBox.value.length < 3) {
        toDis = resp.slice(0,31);
    } 
    toDis.forEach(element => {
        if (element.image == undefined) {
            
        }
        else {
            const newContainer = document.createElement("div");
            let img_src = `${element.image}/high.webp`;
            let img_name = element.name + ` ${element.id}-${element.localId}`;

            
            const newImg = document.createElement("img"); newImg.classList.add("cardImg"); newImg.src=`${element.image}/high.webp`;
            newImg.addEventListener("click", async () => {
                console.log("adding ",img_src, img_name);
                newDeckCard(img_name,img_src)
            })
            newContainer.appendChild(newImg);

            grid.appendChild(newContainer);
        }
    });
});

function displayCurrentDeck() {

    deckGrid.innerHTML = "";
    const cards = DECK_CARD_DATA.cards;

    Object.entries(cards).forEach(([name, quantity]) => {

        const container = document.createElement("div");
        container.classList.add("deck-card");
        const img = document.createElement("img"); img.classList.add("cardImg");
        img.src = DECK_IMAGE_LIST[name];
        img.alt = name;
        img.title = `${name} (x${quantity})`;

        img.draggable = false;

        img.addEventListener("mouseup", (e) => {
            switch (e.button) {
            case 0:
                newDeckCard(name, DECK_IMAGE_LIST[name]);
                break;
            case 1:
                removeDeckCard(name);
                break;
            case 2:
                removeDeckCard(name);
                break;
            default:
                newDeckCard(name, DECK_IMAGE_LIST[name]);
            }
        });
        img.addEventListener("contextmenu", (e) => {
            e.preventDefault();
        })
        

        const count = document.createElement("div");
        count.classList.add("deck-card-count");
        count.textContent = quantity;
        const cardName = document.createElement("div");
        cardName.classList.add("deck-card-name");
        cardName.textContent = name;

        container.appendChild(img);
        container.appendChild(count);
        container.appendChild(cardName);

        deckGrid.appendChild(container);

    });
    const total = getTotalCardCount();

    deckCardCount.textContent = `Cards: ${total}`;

}


async function downloadDeckZip() {
    const zip = new JSZip();
    const cards = DECK_CARD_DATA.cards;

    if (Object.keys(cards).length === 0) {
        alert("deck is empty!");
        return;
    }

    try {

        zip.file(
            `${DECK_CARD_DATA["deckname"]}.pokdata`,
            JSON.stringify(DECK_CARD_DATA, null, 2)
        );
        const imagePromises = Object.keys(cards).map(async (cardName) => {

            const imageUrl = DECK_IMAGE_LIST[cardName];

            if (!imageUrl) {
                console.warn(`Missing image URL for ${cardName}`);
                return;
            }

            try {
                const response = await fetch(imageUrl);

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                const imageBlob = await response.blob();

                const jpgBlob = await convertToJpg(imageBlob);

                const filename = `${cardName}.jpg`;

                zip.file(filename, jpgBlob);


                console.log(`Added: ${filename}`);

            } catch (error) {
                console.error(
                    `Failed to download ${cardName}:`,
                    error
                );
            }
        });

        await Promise.all(imagePromises);

        const zipBlob = await zip.generateAsync({
            type: "blob",
            compression: "DEFLATE",
            compressionOptions: {
                level: 6
            }
        });

        const downloadUrl = URL.createObjectURL(zipBlob);

        const link = document.createElement("a");

        link.href = downloadUrl;
        link.download = `${DECK_CARD_DATA.deckname}.zip`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(downloadUrl);

        console.log("Deck ZIP downloaded!");

    } catch (error) {
        console.error("Failed to create deck ZIP:", error);
        alert("There was an error creating your deck ZIP.");
    }
}



//to remove that really annoying accessibility error that keeps popping up when you hide the modal
window.addEventListener('hide.bs.modal', (event) => { 
  event.target.inert = true;
});
window.addEventListener('show.bs.modal', (event) => {
  event.target.inert = false;
});
