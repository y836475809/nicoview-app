import { NicoPlayData } from "#lib/niconico.js";
import { NicoM3u8Parser } from "#lib/nico-m3u8-parser.js";

export class NicoDownloader {
    constructor(){
        this._isCancel = false
    }

    cancel(){
        this._isCancel = true;
        this._nicoData?.cancel();
    }

    /**
     * 
     * @param {string} videoId 
     * @param {(message:string)=>void} on_progress 
     * @returns {Promise<DownloadResult>}
     */
    async download(videoId, on_progress){
        this._isCancel = false;
        const existsResult = await window.electronAPI.invoke('download:existsFFmpeg');
        if(existsResult.error){
            throw existsResult.error;
        }
        const setupResult = await window.electronAPI.invoke('download:setupDownloadDir');
        if(setupResult.error){
            throw setupResult.error;
        }       
        try {
            this._nicoData = new NicoPlayData(videoId);

            on_progress('watch取得');
            await this._nicoData.watch();
            
            on_progress('コメント取得');
            const commentChats = await this._nicoData.getCommentChats();

            on_progress('動画情報取得');
            const thumbInfo = await this._nicoData.getThumbInfo();
            if(!thumbInfo){
                throw new Error("ThumbInfo取得失敗");
            }
            
            on_progress('サムネイル取得');
            const thumbnailBuffer = await this._nicoData.getThumbnailBuffer();
            
            on_progress('m3u8取得');
            const sourceUrl = await this._nicoData.getSourceUrl();

            const parser = new NicoM3u8Parser();
            const parseData = await parser.parse(sourceUrl);
            if(parseData.maxHeight < 720){
                // return {
                //     message: "低画質",
                //     state: 'skip'
                // };
            }

            let downloadCount = 0;
            const downloadAll = parseData.video.nameUrlList.length + parseData.audio.nameUrlList.length;
            on_progress(`ダウンロード ${downloadCount}/${downloadAll}`);
            for (const {name, url} of parseData.video.nameUrlList) {
                if(this._isCancel){
                    return {
                        message: "Hlsダウンロードキャンセル",
                        state: 'cancel'
                    };
                }
                const result = await window.electronAPI.invoke('download:saveHls', url, name);
                if(result.error){
                    throw result.error;
                }
                downloadCount++;
                on_progress(`ダウンロード ${downloadCount}/${downloadAll}`);
                await new Promise(resolve => setTimeout(resolve, 500));
            }
            for (const {name, url} of parseData.audio.nameUrlList) {
                if(this._isCancel){
                    return {
                        message: "Hlsダウンロードキャンセル",
                        state: 'cancel'
                    };
                }
                const result = await window.electronAPI.invoke('download:saveHls', url, name);
                if(result.error){
                    throw result.error;
                }
                downloadCount++;
                on_progress(`ダウンロード ${downloadCount}/${downloadAll}`);
                await new Promise(resolve => setTimeout(resolve, 500));
            }
            
            on_progress('データ保存');
            const videoManifest = parseData.video.localManifest;
            const audioManifest = parseData.audio.localManifest;
            const saveResult = await window.electronAPI.invoke('download:saveDownloadFiles', {
                thumbInfo: thumbInfo,
                thumbnailBuffer: thumbnailBuffer,
                commentChats: commentChats,
                video: {
                    name: videoManifest.name,
                    localManifest: videoManifest.manifest 
                },
                audio: {
                    name: audioManifest.name,
                    localManifest: audioManifest.manifest
                } 
            });
            if(saveResult.error){
                return {
                    message: `データ保存失敗: ${saveResult.error.message}`,
                    state: 'error',
                };
            }
            return {
                message: 'ダウンロード完了',
                state: 'complete',
                libraryItem: saveResult.result  
            }
        } catch (error) {
            const unknownError = /** @type {Error} */ (error);
            if(this._isCancel){
                return {
                    message: unknownError.message,
                    state: 'cancel',
                };
            }
            return {
                message: unknownError.message,
                state: 'error',
            };
        }


    }
}
