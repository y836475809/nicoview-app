import fs from 'fs';
import path  from 'path';
import { NicoMylistParser } from "#lib/nico-mylist.js";
import { logger } from "#lib/logger.js";


export class NicoMylistStore {
    /**
     * 
     * @param {string} dataDirPath 
     */
    constructor(dataDirPath){
        this._dataDirPath = dataDirPath;     
    }

    /**
     * 
     * @param {string} mylistId 
     * @returns {boolean}
     */
    exists(mylistId){
        const filePath = this._getMylistFilePath(mylistId);
        return fs.existsSync(filePath);
    }

    /**
     * 
     * @param {string} mylistId mylist/68276449 user/1582258
     * @returns {Promise<MyListPage>}
     */
    async getPage(mylistId){
        const mylistFileDirPath = this._getMylistFileDirPath(mylistId);
        const mylistFilePath = this._getMylistFilePath(mylistId);
        const xml = await fs.promises.readFile(mylistFilePath, 'utf-8');
        const parser = new NicoMylistParser();
        const mylistPage = parser.parse(mylistId, xml);
        for (const item of mylistPage.items) {
            const p = path.join(mylistFileDirPath, `${item.video_id}.jpeg`);
            if(fs.existsSync(p)){
                item.thumb_img = p;
            }
        }
        return mylistPage;
    }

    /**
     * 
     * @param {string} mylistId 
     * @returns {string}
     */
    _getMylistFileDirPath(mylistId){
        const name = mylistId.replace("/", "-");
        return path.join(this._dataDirPath, name);
    }

    /**
     * 
     * @param {string} mylistId 
     * @returns {string}
     */
    _getMylistFilePath(mylistId){
        const dirPath = this._getMylistFileDirPath(mylistId)
        const name = mylistId.replace("/", "-");
        return path.join(dirPath, `${name}.xml`);
    }

    /**
     * 
     * @param {string} mylistFileDirPath 
     * @param {string} thumbnailUrl 
     * @returns {string}
     */
    _getSavedImagePath(mylistFileDirPath, thumbnailUrl){
        /** @type {string|null|undefined} */
        let name = '';
        const url = new URL(thumbnailUrl);
        if(url.search){
            name = url.searchParams.get('i');
        }else{
            name = url.pathname.split('/').filter(Boolean).pop();
        }
        if(!name){
            return thumbnailUrl
        }
        const imgFilePath = path.join(mylistFileDirPath, `${name}.jpeg`);
        if(fs.existsSync(imgFilePath)){
            return imgFilePath;
        }else{
            return thumbnailUrl;
        }
    }

    /**
     * 
     * @param {string} mylistId 
     */
    async delete(mylistId){
        try {
            const dirPath = this._getMylistFileDirPath(mylistId);
            await fs.promises.rm(dirPath, { recursive: true, force: true });
        } catch (error) {
            logger.debug(`NicoMylistStore: delete mylistid=${mylistId}, ${error}`);
        }
    }

    /**
     * 
     * @param {string} mylistId 
     * @param {string} xml 
     */
    async savePage(mylistId, xml){
        const dirPath = this._getMylistFileDirPath(mylistId);
        await fs.promises.mkdir(dirPath, {recursive: true});
        const filePath = this._getMylistFilePath(mylistId);
        await fs.promises.writeFile(filePath, xml, 'utf-8');
    }

    /**
     * 
     * @param {string} mylistId 
     * @param {string} videoId 
     * @param {ArrayBuffer} arrayBuffer 
     */
    async saveThumbnail(mylistId, videoId, arrayBuffer){
        const mylistFileDirPath = this._getMylistFileDirPath(mylistId);
        const thumbnailFilePath = path.join(mylistFileDirPath, `${videoId}.jpeg`);
        const buffer = Buffer.from(arrayBuffer);
        await fs.promises.writeFile(thumbnailFilePath, buffer, 'binary');
    }
}
