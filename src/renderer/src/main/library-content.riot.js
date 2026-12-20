import mitt from 'mitt';
import {logger} from "#lib/logger.js";
import * as TimeFormat from "#lib/time-format.js";
import { setGridTableConfig } from '#renderer/common/util.js';

import VirtualGridTable from '#renderer/common/virtual-grid-table.riot';
import Listview from '#renderer/common/listview.riot';
import ModalDialog from '#renderer/common/modal-dialog.riot';

import { getListViewLogic, getGardTableLogic } from '#renderer/common/logic.js';
const listViewLogic = getListViewLogic();
const gridTableLogic = getGardTableLogic();

/** @type {LibraryViewComponent} */
export default {
    ...listViewLogic,
    ...gridTableLogic,

    state:{
        ...listViewLogic.state,
        ...gridTableLogic.state,

        num_filtered_items:0,
        num_items:0,
        searchIconActive: false,
        /** @type {import('#types/events.js').DialogEmitter} */
        dialogEmitter: mitt(),
    },

    components: {
        'virtual-grid-table': VirtualGridTable,
        'listview': Listview,
        'modal-dialog': ModalDialog
    },

    onBeforeMount(props) {
        listViewLogic.onBeforeMount.call(this, props);

        window.electronAPI.on('library:filter', (query) => { 
            const words = query.split(/\s+/);
            this.filterItems(words); 
        });

        window.electronAPI.on('event:library:addItem', async (_) => { 
            this.gridTableItems = new Map();
            const items = await window.electronAPI.invoke('library:getItems');
            items.sort((a, b) => b.creation_date - a.creation_date );
            items.forEach(item => {
                this.gridTableItems.set(item.video_id, item);
            });
            /** @type {GridTableItem[]} */
            const tableRows = items.map((item, index) => {
                return {
                    id: item.video_id
                };
            });
            this.update({
                tableRows: tableRows,
            });
        });
        window.electronAPI.on('event:library:deleteItem', async (_) => { 
            this.gridTableItems = new Map();
            const items = await window.electronAPI.invoke('library:getItems');
            items.sort((a, b) => b.creation_date - a.creation_date );
            items.forEach(item => {
                this.gridTableItems.set(item.video_id, item);
            });
            /** @type {GridTableItem[]} */
            const tableRows = items.map((item, index) => {
                return {
                    id: item.video_id
                };
            });
            this.update({
                tableRows: tableRows,
            });
        });

        this.listActions.click = (index) => {
            const item = this.state.parentItems[index];
            const query = item.query;
            this.setSearchInputValue(query);
            const words = query.split(/\s+/);
            this.filterItems(words);

            this.update({
                searchIconActive: true
            });
        };
        this.listActions.getIconClass = (index) => {
            return 'fas fa-square';
        };
        this.listActions.itemUpdated = () => {
            window.electronAPI.invoke(
                'library:updateSearchItems', this.state.parentItems);
        };
    },
    onMounted(props, state) {
        this.loadItems();
    },
    getGridItemInfos(id){
        const item = this.gridTableItems.get(id);
        if(!item){
            return [];
        }
        return [
            `動画ID: ${item.video_id}`,
            `動画形式: ${item.video_type}`,
            `再生時間: ${TimeFormat.toTimeString(item.play_time)}`,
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
    async onGridContextMenu(id){
        const item = this.gridTableItems.get(id);
        if(!item){
            return;
        }
        const videoId = item.video_id;
        const cmd = await window.electronAPI.invoke('library:showContextMenu', videoId);
        if(cmd === 'delete'){
            const ret = await window.electronAPI.invoke('showMsgBox', 'okCancel', '削除しますか？');
            if(ret){
                await window.electronAPI.invoke('library:deleteItem',  videoId);
            }
        }
    },
    async loadItems(){  
        /** @type {GridTableColumn[]} */
        const columns = [
            { key: 'thumbImg', label: 'サムネイル', width: 200 },
            { key: 'title', label: '名前', width: 200 },
            { key: 'command', label: '操作', width: 100 },
            { key: 'info', label: '情報', width: 100 },
            { key: 'creationAt', label: '作成日', width: 100 },
            { key: 'pubAt', label: '投稿日', width: 100 },
            { key: 'playCount', label: '再生回数', width: 100 },
        ];
        const config = await window.electronAPI.invoke('config:get');
        const configCols = config.library_nico_grid.columns;
        setGridTableConfig(configCols, columns);

        this.gridTableItems = new Map();
        const items = await window.electronAPI.invoke('library:getItems');
        items.sort((a, b) => b.creation_date - a.creation_date );
        items.forEach(item => {
            this.gridTableItems.set(item.video_id, item);
        });
        /** @type {GridTableItem[]} */
        const tableRows = items.map((item, index) => {
            return {
                id: item.video_id
            };
        });

        const searchItems = await window.electronAPI.invoke('library:getSearchItems');

        this.update({
            parentItems: searchItems,
            columns: columns,
            tableRows: tableRows,
            num_filtered_items: tableRows.length,
            num_items: this.gridTableItems.size,
        });
    },
    getSearchInputElem() {
        const elem = (/** @type {HTMLInputElement} */ (this.$(".search-container > .search-input")));
        return elem;
    },
    getSearchInputValue() {
        const elem = this.getSearchInputElem();
        return elem.value;
    },
    setSearchInputValue(value) {
        const elem = this.getSearchInputElem();
        elem.value = value;
    },
    /**
     * 
     * @param {KeyboardEvent} e 
     */
    onkeydownSearchInput(e) {
        if(e.code.toLowerCase()=="enter"){
            const query = this.getSearchInputValue();
            const words = query.split(/\s+/);
            this.filterItems(words);
        }
        if(this.state){
            this.update({
                searchIconActive: false
            });
        }
    },
    filterItems(words) {
        /** @type {GridTableItem[]} */
        const tableRows = [];
        for (const [key, item] of this.gridTableItems.entries()) {
            const target = [
                item.video_id,
                item.title,
                ...item.tags
            ].join(" ").toLocaleLowerCase();
            for (const word of words) {
                if(target.includes(word)){
                    tableRows.push({
                        id: item.video_id
                    });
                    break;
                }
            }
        }

        this.update({
            tableRows: tableRows,
            num_filtered_items: tableRows.length
        });
    },
    onclickShowAll(e) {
        this.setSearchInputValue("");

        /** @type {GridTableItem[]} */
        const tableRows = [];
        for (const [key, item] of this.gridTableItems.entries()) {
            tableRows.push({
                id: item.video_id
            });
        }

        this.update({
            searchIconActive: false,
            tableRows: tableRows,
            num_filtered_items: tableRows.length,
        });
    },
    onclickSaveSearch() {
        const query = this.getSearchInputValue();
        if(!query){
            return;
        }
        
        /** @type {LibrarySearchItem} */
        const item = { 
            title: query, 
            query: query,
            target_ids: [],
            marked: false
        };

        const items = [...this.state.parentItems];
        items.push(item);
        this.update({
            searchIconActive: true,
            parentItems: items
        });

        window.electronAPI.invoke(
            'library:updateSearchItems', items);
    },
    /**
     * 
     * @param {string[]} video_ids 
     * @returns 
     */
    async deleteLibraryData(video_ids) {
        let cancel = false;
        this.state.dialogEmitter.emit('dialog:open', {
            showok: false,
            showcancel: true,
            message: "..."
        });
        this.state.dialogEmitter.on('dialog:cancel', () => {
            cancel = true;
        });    
        const error_ids = [];
        for (let index = 0; index < video_ids.length; index++) {
            if(cancel){
                break;
            }
            const video_id = video_ids[index];
            this.state.dialogEmitter.emit('dialog:update-message', {
                message: `${video_id}を削除中`
            });
            const err = await window.electronAPI.invoke('library:deleteItem', video_id);
            if(err){
                logger.error(err.message);
                error_ids.push(video_id);
            }
        }
        if(error_ids.length > 0){
            const msg = `${error_ids.length}個の削除に失敗\n詳細はログを参照`;
            await window.electronAPI.invoke('showErrorMsgBox', msg);
        }
        this.state.dialogEmitter.emit('dialog:close');
    },
    /**
     * 
     * @param {string} video_id 
     * @returns 
     */
    async convertVideo(video_id) {
        this.state.dialogEmitter.emit('dialog:open', {
            showok: false,
            showcancel: true,
            message: "mp4に変換中..."
        });
        const err = await window.electronAPI.invoke('library:convertToMp4', video_id);
        this.state.dialogEmitter.emit('dialog:close'); 
        if(err){
            await window.electronAPI.invoke('showErrorMsgBox', err.message);
        }   
    },
    /**
     * 
     * @param {LibraryItem} item 
     * @param {boolean} online 
     * @returns 
     */
    async play(item, online) {
        const video_id = item.video_id;
        const video_type = item.video_type;
        if(video_type.endsWith('mp4')){
            window.electronAPI.invoke('player:play', video_id, online);  
        }else{
            await window.electronAPI.invoke('showMsgBox', 'ok', `${video_type}のため再生できません`);
        }  
    }
};
