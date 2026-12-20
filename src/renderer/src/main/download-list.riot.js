import { NicoDownloader } from "#lib/nico-downloader.js";
import { ScheduledTask } from "#lib/scheduled-task.js";
import { logger } from "#lib/logger.js";

import VirtualGridTable from '#renderer/common/virtual-grid-table.riot';
import DownloadSchedule from '#renderer/main/download-schedule.riot';

import { getGardTableLogic } from '#renderer/common/logic.js';
const gridTableLogic = getGardTableLogic();

/** @type {Map<DownloadState, string>} */
const message_map = new Map([
    ['wait', '待機'],
    ['downloading', 'ダウンロード中'],
    ['complete', 'ダウンロード完了'],
    ['error', 'ダウンロード失敗'],
    ['skip', 'スキップ'],
    ['cancel', 'キャンセル']
]);

/** @type {DownloadViewComponent} */
export default {
    ...gridTableLogic,
    
    state: {
        dl_disabled:"",
        schedule: {
            hour: -1,
            minute: -1,
            enable: false
        },
        ...gridTableLogic.state
    },

    components: {
        'virtual-grid-table': VirtualGridTable,
        'download-schedule': DownloadSchedule,
    },

    nicoDownloader: null,

    /** @type {ScheduledTask} */
    scheduled_task: new ScheduledTask(),

    downloading: false,
    isCancel: false,

    stateMessageMap: new Map(),
    
    onBeforeMount() {
        window.electronAPI.on('download:addItem', async (item) => {
            if(!this.gridTableItems.has(item.video_id)){
                await this.addDownloadItem(item);
            }
        }); 
    },
    onMounted() {
        this.initSchedule();
        this.initGridTable();
        this.loadItems();
    },
    async onGridContextMenu(id){
        const item = this.gridTableItems.get(id);
        if(!item){
            return;
        }
        const videoId = item.video_id;
        const cmd = await window.electronAPI.invoke('download:showContextMenu', videoId);
        if(cmd === 'delete'){
            const ret = await window.electronAPI.invoke('showMsgBox', "okCancel", '削除しますか?');
            if(ret){
                await this.deleteDownloadItem(videoId);
            }
        }
    },
    async initSchedule(){
        const schedule = (await window.electronAPI.invoke('config:get')).download.schedule;
        this.update({
            schedule: schedule
        });
        this.scheduled_task.setParams(schedule.hour, schedule.minute, this.startDownload)
        if(schedule.enable){
            this.scheduled_task.start();
        }
    },
    async onChangeSchedule(hour, minute, enable){
        const downloadConfig = (await window.electronAPI.invoke('config:get')).download;
        downloadConfig.schedule = {
            hour: hour,
            minute: minute,
            enable: enable
        };
        await window.electronAPI.invoke('config:set', 'download', downloadConfig);

        this.state.schedule = {
            hour: hour,
            minute: minute,
            enable: enable
        };

        if(enable){
            this.scheduled_task.stop();
            this.scheduled_task.setParams(hour, minute, this.startDownload)
            this.scheduled_task.start();
        }else{
            this.scheduled_task.stop();
        }
    },

    getGridItemInfos(id){
        const item = this.gridTableItems.get(id);
        if(!item){
            return [];
        }
        return [
            `動画ID: ${item.video_id}`,
        ];
    },

    getDownloadState(id){
        const item = this.gridTableItems.get(id);
        if(!item){
            return '';
        }
        const state = item.state;
        const msg = message_map.get(state);
        if(!msg){
            return '';
        }
        const p = this.stateMessageMap.get(id);
        if(p){
            return msg + ":" + p;
        }
        return msg;
    },
    /**
     * 
     * @param {string} videoId 
     * @param {string} messgae 
     * @param {DownloadState} state 
     */
    updateDownloadState(videoId, messgae, state){
        this.stateMessageMap.set(videoId, messgae);
        const item = this.gridTableItems.get(videoId);
        if(item){
            item.state = state;
            this.update();
        }
    },

    initGridTable(){
        /** @type {GridTableColumn[]} */
        const columns = [
            { key: 'thumbImg', label: 'サムネイル', width: 200 },
            { key: 'title', label: '名前', width: 200 },
            { key: 'command', label: '操作', width: 100 },
            { key: 'info', label: '情報', width: 100 },
            { key: 'state', label: '状態', width: 100 },
        ];
        this.update({
            columns: columns,
        });
    },
    async loadItems(){
        const items = await window.electronAPI.invoke('download:getItems');
        this.gridTableItems = new Map();
        items.forEach(item => {
            this.gridTableItems.set(item.video_id, item);
        });
        
        /** @type {GridTableItem[]} */
        const tableRows = [];
        for (const item of items) {
            tableRows.push({
                id: item.video_id,
            });
        }
        this.update({
            tableRows: tableRows,
        });
    },
    async onclickStartDownload(e) {
        this.scheduled_task.stop();

        await this.startDownload();

        if(this.state.schedule.enable){
            this.scheduled_task.start();
        }
    },
    onclickStopDownload(e) {
        this.nicoDownloader?.cancel();
        this.isCancel = true;
    },
    async onclickClearDownloadedItems() {
        await this.clearDownloadItems();
    },
    async onChangeDownloadItem() {
        /** @type {DownloadItem[]} */
        const items = [];
        for (const [videoId, item] of this.gridTableItems) {
            /** @type {DownloadState} */
            let state = 'complete';
            if(item.state !== 'complete'){
                state = 'wait';
            }
            items.push({
                thumb_img: item.thumb_img,
                video_id: videoId,
                title: item.title,
                state: state
            });
        }
        await window.electronAPI.invoke('download:saveItems', items);
    },
    /**
     * 
     * @param {DownloadItem} item 
     */
    async addDownloadItem(item) {
        this.gridTableItems.set(item.video_id, item);
        this.state.tableRows.push({
            id: item.video_id
        });
        this.updateDownloadState(item.video_id, '', 'wait');
        await this.onChangeDownloadItem(); 
    },
    /**
     * 
     * @param {string} videoId
     */
    async deleteDownloadItem(videoId) {
        if(this.downloading){
            await window.electronAPI.invoke(
                'showErrorMsgBox' ,`ダウンロード中`);
            return;
        }

        this.gridTableItems.delete(videoId);
        const tableRows = this.state.tableRows.filter(row => {
            return row.id !== videoId;
        })
        this.update({
            tableRows: tableRows
        });

        window.electronAPI.invoke('download:deleteItem', videoId);
        await this.onChangeDownloadItem();
    },

    async clearDownloadItems() {
        if(this.downloading){
            await window.electronAPI.invoke(
                'showErrorMsgBox' ,`ダウンロード中`);
            return;
        }

        const tableRows = [...this.state.tableRows];
        const delRows = [];
        const restRows = [];
        for (const row of tableRows) {
            const item = this.gridTableItems.get(row.id);
            if(item){
                if(item.state === 'complete'){
                    delRows.push(row);
                }else{
                    restRows.push(row);
                }
            }
        }
        for (const delRow of delRows) {
            const videoId = delRow.id;
            this.gridTableItems.delete(videoId);
        }
        this.update({
            tableRows: restRows
        });
        await this.onChangeDownloadItem();
    },
    /**
     * ダウンロード待ち、状態更新
     * @param {number} wait_time 
     * @param {string} video_id
     * @param {()=>Promise<boolean>} do_cancel 
     */
    async wait(wait_time, video_id, do_cancel) {
        for (let index = wait_time; index >= 0; index--) {
            if(await do_cancel()){
                break;
            }
            await new Promise(resolve => setTimeout(resolve, 1000));
            this.updateDownloadState(video_id, `待機中 ${index}秒`, 'wait');
        }   
    },
    async startDownload() {
        if(this.downloading){
            await window.electronAPI.invoke(
                'showErrorMsgBox' ,`ダウンロード中`);
            return;
        }
        const wait_time = 10;

        /** @type {string} */
        let video_id = '';
        try {
            this.isCancel = false;
            for (const [videoId, item] of this.gridTableItems) {
                video_id = videoId;
                if(item.state === 'complete'){
                    continue;
                }
                await this.wait(wait_time, videoId, async ()=>{ 
                    return this.isCancel;
                });
                if(this.isCancel){
                    this.updateDownloadState(video_id, 'キャンセル', 'wait');
                    break;
                }

                this.downloading = true;

                this.nicoDownloader = new NicoDownloader();
                const result = await this.nicoDownloader.download(video_id, (message) => {
                    this.updateDownloadState(
                        video_id, message, 'downloading');
                });
                if(result.state === 'complete'){
                    this.updateDownloadState(
                        video_id, result.message, result.state);
                    if(!result.libraryItem){
                        throw new Error(`ライブラリ項目の取得失敗: ${video_id}`);
                    }
                    await this.onChangeDownloadItem();
                    await window.electronAPI.invoke('library:addItem', result.libraryItem);
                }
                if(result.state === 'skip'){
                    this.updateDownloadState(
                        video_id, result.message, result.state);
                }else if(result.state === 'cancel'){
                    this.updateDownloadState(
                        video_id, 'ユーザーキャンセル', result.state);
                    break;
                }else if(result.state === 'error'){
                    this.updateDownloadState(
                        video_id, result.message, result.state);
                    break;
                }
                // await this.onChangeDownloadItem();     
            }
            this.downloading = false;
        } catch (error) {
            const unknownError = /** @type {Error} */ (error);
            this.updateDownloadState(video_id, unknownError.message, 'error');
            logger.error(`download video_id=${video_id}: `, error);
            await window.electronAPI.invoke('showErrorMsgBox', `${unknownError.message}:${unknownError.stack}`);
        } finally {
           this.downloading = false;
        }
    }
};
