import { logger } from "#lib/logger.js";
import VirtualGridTable from '#renderer/common/virtual-grid-table.riot';

import { getGardTableLogic } from '#renderer/common/logic.js';
const gridTableLogic = getGardTableLogic();

/** @type {HistoryViewComponent} */
export default {
    ...gridTableLogic,

    state: {
        ...gridTableLogic.state
    },

    components: {
        'virtual-grid-table': VirtualGridTable,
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
    getCmdParam(item, target){
        if(target === 'videoId'){
            return item.video_id;
        }
        if(target === 'title'){
            return item.title;
        }
        if(target === 'thumbnailUrl'){
            return item.thumb_img;
        }
        return '';
    },
    onBeforeMount() {
        window.electronAPI.on('download:addItem', async (item) => {
            for (const row of this.state.tableRows) {
                if(row.id === item.video_id){
                    row.download = true;
                }
            }
            this.update();
        });
        window.electronAPI.on('download:deleteItem', async (videoId) => {
            for (const row of this.state.tableRows) {
                if(row.id === videoId){
                    row.download = false;
                }
            }
            this.update();  
        });
        window.electronAPI.on('library:addItem', async (item) => {
            for (const row of this.state.tableRows) {
                if(row.id === item.video_id){
                    row.saved = true;
                }
            }
            this.update();
        });
        window.electronAPI.on('library:deleteItem', async (item) => {
            for (const row of this.state.tableRows) {
                if(row.id === item.video_id){
                    row.saved = false;
                }
            }
            this.update();
        });
        window.electronAPI.on('history:addItem', async (item) => {
            await this.addData(item);
        });
    },
    initGridTable(){
        /** @type {GridTableColumn[]} */
        const columns = [
            { key: 'thumbImg', label: 'サムネイル', width: 200 },
            { key: 'title', label: '名前', width: 200 },
            { key: 'command', label: '操作', width: 100 },
            { key: 'info', label: '情報', width: 100 },
            { key: 'playAt', label: '再生日', width: 100 },
        ];
        this.update({
            columns: columns,
        });
    },
    onMounted() {
        this.initGridTable();
        this.loadItems();
    },
    async addData(item) {
        this.gridTableItems.set(item.video_id, item);

        const videoId = item.video_id;
        const saved = await window.electronAPI.invoke('library:exists', videoId);
        const videoIds = await window.electronAPI.invoke('download:getMarkedIds');
        const download = videoIds.includes(videoId);
        this.state.tableRows.unshift({
            id: item.video_id,
            saved: saved,
            download: download
        });

        this.update();
    },

    async loadItems() {
        try {
            const items = await window.electronAPI.invoke('history:getItems');
            this.gridTableItems = new Map();
            items.forEach(item => {
                this.gridTableItems.set(item.video_id, item);
            });
            const videoIds = await window.electronAPI.invoke('download:getMarkedIds');

            /** @type {GridTableItem[]} */
            const tableRows = [];
            for (const item of items) {
                const videoId = item.video_id;
                const saved = await window.electronAPI.invoke('library:exists', videoId);
                const download = videoIds.includes(videoId);
                tableRows.push({
                    id: item.video_id,
                    saved: saved,
                    download: download
                });
            }
            this.update({
                tableRows: tableRows,
            });
        } catch (error) {
            logger.error(error);
            await await window.electronAPI.invoke(
                'showErrorMsgBox', `再生履歴の読み込み失敗\n${error.message}`);
        }
    }
};
