import { ipcMain, shell } from 'electron';
import fs from "fs";
import { ConvertMP4 } from "#lib/video-converter.js";
import { NicoVideoData } from "#lib/nico-data-file.js";
import { LibraryJsonFiles, LibraryXmlFiles, getPlayDataFromLibrary } from "#lib/librasy-file.js";
import { Store } from "#lib/store.js";
import { popupContextMenu } from "#main/util.js";

/**
 * 
 * @param {import('#lib/library.js').Library} library 
 * @param {import('#lib/config.js').Config} config 
 * @param {MySend} sendMain 
 */
export function registerLibraryHandlers(library, config, sendMain){
    /** @type {MyIpcMain} */
    const myIpcMain = ipcMain;

    const dataDir = config.get().data_dir;
    if(!dataDir){
        throw new Error(`dataDir is null`);
    }
    const store = new Store(dataDir);

    myIpcMain.handle('library:getItems', async (event) => {
        const items = library.getItems();
        return items.map(item=>{
            item.thumb_img = getLibraryThumbImgPath(item);
            return item;
        });
    });

    myIpcMain.handle('library:getItem', async (event, vieoId) => {
        return library.getItem(vieoId);
    });

    myIpcMain.handle('library:addItem', async (event, item) => {
        await library.addItem(item);
        sendMain('event:library:addItem', item);
    });

    myIpcMain.handle('library:deleteItem', async (event, videoId) => {
        const item = library.getItem(videoId);
        if(!item){
            // 削除済み
            sendMain('event:library:deleteItem', videoId);
            return null;
        }

        try {
            await library.delete(videoId);
        } catch (error) {
            return new Error(`error: library.delete ${videoId}`);
        }

        /** @type {string[]} */
        const filePaths = [];
        if(item.data_type === 'json'){
            const lf = new LibraryJsonFiles(
                item.dirpath, item.video_id, 
                item.common_filename, 'filename',
                item.thumbnail_size);
            filePaths.push(
                lf.thumbImgPath,
                lf.thumbInfoPath,
                lf.commentsPath,
                lf.videoPath);
        }
        if(item.data_type === 'xml'){
            const lf = new LibraryXmlFiles(
                item.dirpath, item.video_id, item.common_filename, item.video_type);
            filePaths.push(
                lf.thumbImgPath,
                lf.thumbInfoPath,
                lf.commentsPath,
                lf.videoPath);
        }
        for (const filePath of filePaths) {
            if (fs.existsSync(filePath)) {
                try {
                    await shell.trashItem(filePath);
                } catch (error) {
                    return new Error(`${filePath}のゴミ箱への移動に失敗`);
                }
            }
        }
        sendMain('event:library:deleteItem', item.video_id);
        return null;
    });
    
    myIpcMain.handle('library:getLocalThumbnailPath', async (event, videoId) => {
        const item = library.getItem(videoId);
        if(!item){
            return null;
        }
        const thumbPath = getLibraryThumbImgPath(item)
        return thumbPath;
    })

    /**
     * 
     * @param {LibraryItem} item 
     * @returns {string}
     */
    function getLibraryThumbImgPath(item){
        if(item.data_type === 'json'){
            const lf = new LibraryJsonFiles(
                item.dirpath, item.video_id, 
                item.common_filename, 'filename',
                item.thumbnail_size);
            return lf.thumbImgPath;
        }
        if(item.data_type === 'xml'){
            const lf = new LibraryXmlFiles(
                item.dirpath, item.video_id, item.common_filename, item.video_type);
            return lf.thumbImgPath;
        }
        throw new Error(`not found data_type ${item.data_type}`);
    }

    myIpcMain.handle('library:exists', async (event, videoId) => {
        return library.has(videoId);
    });

    myIpcMain.handle('library:getPlayData', async (event, videoId) => {
        const item = library.getItem(videoId);
        if(!item){
            return null;
        }
        return getPlayDataFromLibrary(item);
    });

    myIpcMain.handle('library:getSearchItems', async (event) => {
        const name = 'library-search';
        if(!store.has(name)){
            await store.load(name);
        }
        return store.getItems(name);
    });

    myIpcMain.handle('library:updateSearchItems', async (event, items) => {
        const name = 'library-search';
        store.setItems(name, items);
        await store.save(name);
    });

    myIpcMain.handle('library:filter', async (event, query) => {
        sendMain('library:filter', query);
    });

    myIpcMain.handle('library:convertToMp4', async (event, videoId) => {
        const item = library.getItem(videoId);
        if(!item){
            return new Error(`${videoId}が存在しない`);
        }
        const videoData = new NicoVideoData(item);
        const ffmpegPath = config.get().ffmpeg_path;
        if(!ffmpegPath){
            return new Error(`ffmpegのパスが設定されていない`);
        }
        if(fs.existsSync(ffmpegPath)){
            return new Error(`${ffmpegPath}が存在しない`);
        }
        const cnv_mp4 = new ConvertMP4();
        const err = await cnv_mp4.convert(ffmpegPath, videoData.getVideoPath());
        return err;
    });

    myIpcMain.handle('library:showContextMenu', async (event, videoId) => {
        const cmd = await popupContextMenu(event.sender, [
            {
                label: '削除',
                command: 'delete'
            },
        ]);
        return cmd;
    }); 
}
