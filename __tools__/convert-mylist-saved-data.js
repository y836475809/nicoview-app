import fs from 'node:fs';
import path  from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { NicoMylistParser } from "#lib/nico-mylist.js";

const __dirname = import.meta.dirname;

/**
 * 
 * @param {string} dataDir 
 * @returns {string[]}
 */
function listMylistPage(dataDir){
    const entries = fs.readdirSync(dataDir, { withFileTypes: true });
    const mylistXmlFiles = entries
    .filter((entry) => entry.isFile() && path.extname(entry.name) === '.xml')
    .map((entry) => entry.name);
    // mylist-12345.xml mylist-12345-img.json 
    // user-12345.xml user-12345-img.json
    return mylistXmlFiles;
}

/**
 * 
 * @param {string} filename mylist-12345.xml user-12345.xml
 */
function getId(filename){
    return  filename.replace('.xml', '');
}

/**
 * @param {string} dataDir 
 * @param {string} mylistId mylist-12345 user-12345
 */
async function copyData(dataDir, mylistId){
    const srcPath2 = path.join(dataDir, `${mylistId}-img.json`);
    if(!fs.existsSync(srcPath2)){
        return;
    }

    const distDir = path.join(dataDir, mylistId);
    fs.mkdirSync(distDir, { recursive: true });

    const srcPath1 = path.join(dataDir, `${mylistId}.xml`);
    const distPath1 = path.join(distDir, `${mylistId}.xml`);
    fs.copyFileSync(srcPath1, distPath1);

    const content = fs.readFileSync(srcPath2, 'utf-8');
    /** @type {string[][]} */
    const urlBase64List = JSON.parse(content);
    const cacheMap = getImageCacheMap(urlBase64List);

    const xml = fs.readFileSync(srcPath1, 'utf-8');
    const parser = new NicoMylistParser();
    const mylistPage = parser.parse(mylistId, xml);
    for (const item of mylistPage.items) {
        const video_id = item.video_id;
        const thumb_img = item.thumb_img;
        const base64 = cacheMap.get(thumb_img);
        const thumbPath = path.join(distDir, `${video_id}.jpeg`);
        if(base64){
            const base64Str = base64.replace('data:image/jpeg;base64,', '');
            const buffer = Buffer.from(base64Str, 'base64'); 
            fs.writeFileSync(thumbPath, buffer, 'binary');
        }else{
            const res = await fetch(thumb_img);
            if(res.ok){
                const arrayBuffer = await res.arrayBuffer();
                const buffer = Buffer.from(arrayBuffer);
                fs.writeFileSync(thumbPath, buffer, 'binary');
                await setTimeout(500);
            }else{
                console.log(`fetch error ${res.status}, ${mylistId}/${video_id}:${thumb_img}`);
            }
        }
    }
    return;
}

/**
 * 
 * @param {string[][]} urlBase64List 
 * @returns {Map<string, string>} 
 */
function getImageCacheMap(urlBase64List){
    const m = new Map();
    for (const urlBase64 of urlBase64List) {
        const url = urlBase64[0];
        const base64 = urlBase64[1];
        m.set(url, base64);
    }
    return m;
}

async function main(dataDir){
    const mylistXmlFiles = listMylistPage(dataDir);
    let count = 0;
    const num = mylistXmlFiles.length;
    for (const mylistXmlFile of mylistXmlFiles) {
        const mylistId = getId(mylistXmlFile);
        await copyData(dataDir, mylistId);
        count++;
        console.log(`${count}/${num}`);
    }
}

// const mylistDataDir = path.join(__dirname, 'tmp');
const mylistDataDir = process.argv[2];
console.log(mylistDataDir);
await main(mylistDataDir);
