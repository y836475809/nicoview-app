import { ipcMain, app, session } from 'electron';
import fs from "fs";
import path from "path";
import * as NicoLogin from "#lib/nico-login.js";
import { spawn } from 'child_process';
import { Store } from "#lib/store.js";
import { LibraryJsonFiles } from "#lib/librasy-file.js";
import { popupContextMenu } from "#main/util.js";

const storeName = 'download';

/**
 * @param {import('#lib/config.js').Config} config 
 * @param {MySend} sendMain 
 */
export function registerDownloadHandlers(config, sendMain){
    /** @type {MyIpcMain} */
    const myIpcMain = ipcMain;

    const appConfig = config.get();
    const dataDir = appConfig.data_dir;
    if(!dataDir){
        throw new Error(`dataDir is null`);
    }
    const store = new Store(dataDir);
    const downloadDir = appConfig.download.dir;
    if(!downloadDir){
        throw new Error(`downloadDir is null`);
    }

    const downloadTmpDir = path.join(app.getPath('temp'), '_nicoview_tmp', 'download');
    const ffmpegPath = appConfig.ffmpeg_path;

    // download
    myIpcMain.handle('download:addItem', async (event, item) => {
        sendMain('download:addItem', item);

        if(!store.has(storeName)){
            await store.load(storeName);
        }
        const storItems = store.getItems(storeName);
        const index = storItems.findIndex(s => s.video_id === item.video_id);
        if(index >= 0){
            return;
        }
        store.addItem(storeName, item);
        await store.save(storeName);
    });
    myIpcMain.handle('download:deleteItem', async (event, vieoId) => {
        sendMain('download:deleteItem', vieoId);
        store.deleteItem(storeName, (item) => {
            return item.video_id != vieoId;
        });
        await store.save(storeName);
    });
    myIpcMain.handle('download:getItems', async (event) => {
        if(!store.has(storeName)){
            await store.load(storeName);
        }
        return store.getItems(storeName);
    });
    myIpcMain.handle('download:saveItems', async (event, items) => {
        store.setItems(storeName, items);
        await store.save(storeName);
    });
    myIpcMain.handle('download:getMarkedIds', async (event) => {
        if(!store.has(storeName)){
            await store.load(storeName);
        }
        const items = store.getItems(storeName);
        if(!items){
            return [];
        }
        /** @type string[] */
        const ids = [];
        items.forEach(item => {
            if(item.state !== 'complete'){
                ids.push(item.video_id);
            } 
        });
        return ids;
    });

    myIpcMain.handle('download:showContextMenu', async (event, videoId) => {
        const cmd = await popupContextMenu(event.sender, [
            {
                label: '削除',
                command: 'delete'
            }
        ]);
        return cmd;
    }); 

    myIpcMain.handle('download:existsFFmpeg', async (event) => {
        if(!ffmpegPath){
            return {
                error: {
                    name: 'ConfigError',
                    message: `ffmpegPath is ${ffmpegPath}`,
                    stack: 'download:hlsToMp4' 
                }
            }
        }
        if(!fs.existsSync(ffmpegPath)){
            return {
                error: {
                    name: 'FileError',
                    message: `not exists ${ffmpegPath}`,
                    stack: 'download:hlsToMp4' 
                }
            }
        }
        return {result: true};
    });

    myIpcMain.handle('download:setupDownloadDir', async (event) => {
        try {
            await fs.promises.rm(downloadTmpDir, { recursive: true, force: true });
            await fs.promises.mkdir(downloadTmpDir, { recursive: true });
        } catch (error) {
            const unknownError = /** @type {Error} */ (error);
            return {
                error: {
                    name: unknownError.name, 
                    message: unknownError.message,
                    stack: unknownError.stack || 'at download:setupDownloadDir',
                }
            };
        }
        return {result: true};
    });

    myIpcMain.handle('download:saveHls', async (event, url, filename) => {
        try {
            await fs.promises.mkdir(downloadTmpDir, { recursive: true });
            const filePath = path.join(downloadTmpDir, filename);

            const nicoSession = session.fromPartition(NicoLogin.LOGIN_SESSTION_NAME);
            const res = await nicoSession.fetch(url);
            if (!res.ok) {
                return {
                    error: {
                        name: 'HTTPError', 
                        message: `status: ${res.status}`,
                        stack: 'at download:saveHls nicoSession.fetch',
                    }
                };
            }
            const arrayBuff = await res.arrayBuffer();
            await writeBinary(filePath, arrayBuff);
        } catch (error) {
            if (error instanceof DOMException) {
                if (error.name === 'TimeoutError') {
                    return {
                        error: {
                            name: error.name, 
                            message: error.message,
                            stack: error.stack || 'at download:saveHls nicoSession.fetch',
                        }
                    };
                }
                if (error.name === 'AbortError') {
                    // abort;
                    return {result: true};
                }
            }

            // 通常のネットワークエラー (TypeError)
            if (error instanceof TypeError) {
                return {
                    ok: false,
                    error: {
                        name: 'TypeError', 
                        message: error.message,
                        stack: error.stack || 'at download:saveHls nicoSession.fetch',
                    }
                };
            }

            // その他一般的なエラー
            const unknownError = /** @type {Error} */ (error);
            return {
                error: {
                    name: 'unknownError', 
                    message: unknownError.message || 'error',
                    stack: unknownError.stack || 'at download:saveHlsMedia',
                }
            };
        }
        return {result: true};
    });

    myIpcMain.handle('download:saveDownloadFiles', async (event, data) => {
        await fs.promises.mkdir(downloadTmpDir, { recursive: true });
        const videoManifestFilePath = path.join(downloadTmpDir, data.video.name);
        const audioManifestFilePath = path.join(downloadTmpDir, data.audio.name);
        const libraryJsonFiles = new LibraryJsonFiles(
            downloadDir, data.thumbInfo.video.video_id, 
            data.thumbInfo.video.title, 'title', 'L');
        const videoPath = libraryJsonFiles.videoPath;
        try {
            await fs.promises.writeFile(videoManifestFilePath, data.video.localManifest, 'utf-8');
            await fs.promises.writeFile(audioManifestFilePath, data.audio.localManifest, 'utf-8');

            await hlsToMp4(data.video.name, data.audio.name, videoPath);
            // await fs.promises.rename(path.join(downloadTmpDir, 'out.mp4'), videoPath);
        } catch (error) {
            const unknownError = /** @type {Error} */ (error);
            return {
                error: {
                    name: unknownError.name,
                    message: unknownError.message,
                    stack: unknownError.stack || 'download:hlsToMp4'
                }
            } 
        }
        
        try {
            await writeJson(libraryJsonFiles.commentsPath, data.commentChats);
            await writeJson(libraryJsonFiles.thumbInfoPath, data.thumbInfo);
            await writeBinary(libraryJsonFiles.thumbImgPath, data.thumbnailBuffer);
        } catch (error) {
            const unknownError = /** @type {Error} */ (error);
            return {
                error: {
                    name: unknownError.name,
                    message: unknownError.message,
                    stack: unknownError.stack || 'download:hlsToMp4' 
                }
            } 
        }
        const libraryItem = makeLibraryItem(
            data.thumbInfo, downloadDir, libraryJsonFiles.filename);
        return {
            result: libraryItem
        };
    });

    /**
     * @param {ThumbInfo} thumbInfo 
     * @param {string} dirPath 
     * @param {string} filename 
     * @returns {LibraryItem}
     */
    function makeLibraryItem(thumbInfo, dirPath, filename){
        const video = thumbInfo.video;
        const tags = thumbInfo.tags.map(tag => tag.name);
        return {
            data_type: 'json',
            title: video.title,
            video_id: video.video_id,
            video_type: video.video_type,
            dirpath_id: '',
            dirpath: dirPath,
            common_filename: filename,
            thumbnail_size: 'L',
            thumb_img : video.largeThumbnailURL,
            modification_date: -1,
            creation_date: new Date().getTime(),
            pub_date: Math.floor(Date.parse(video.postedDateTime) / 1000),
            last_play_date: -1,
            play_count: 0,
            play_time: video.duration,
            tags: tags,
            is_economy: thumbInfo.is_economy,
            is_deleted: thumbInfo.is_deleted
        };
    }

    /**
     * 
     * @param {string} videoManifestFilePath 
     * @param {string} audioManifestFilePath
     * @param {string} videoPath 
     * @returns {Promise<void>}
     */
    async function hlsToMp4(videoManifestFilePath, audioManifestFilePath, videoPath){
        return new Promise((resolve, reject) => {
            const child = spawn(`"${ffmpegPath}"`, [
                "-allowed_extensions", "ALL", 
                "-protocol_whitelist", "file,crypto",
                "-i", `"${videoManifestFilePath}"`, 
                "-allowed_extensions", "ALL", 
                "-protocol_whitelist", "file,crypto",
                "-i", `"${audioManifestFilePath}"`, 
                "-c", "copy", `"${videoPath}"`
            ],
            { 
                cwd: downloadTmpDir,
                shell: true
            });
            child.on('uncaughtException', (error) => {
                reject(error);
            });
            child.on("error", (error)=>{
                reject(error);
            });
            child.on("close", (code) => {
                resolve();
            });
        });   
    }
    
    /**
     * 
     * @param {string} filePath 
     * @param {any} json 
     */
    async function writeJson(filePath, json){
         await fs.promises.writeFile(filePath, JSON.stringify(json, null, "  "), 'utf-8');
    }

    /**
     * 
     * @param {string} filePath 
     * @param {ArrayBuffer} arrayBuffer 
     */
    async function writeBinary(filePath, arrayBuffer){
        const buffer = Buffer.from(arrayBuffer);
        await fs.promises.writeFile(filePath, buffer, 'binary');
    }
}
