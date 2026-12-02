import mitt from 'mitt';
import { NicoMylist } from "#lib/nico-mylist.js";

import VirtualGridTable from '#renderer/common/virtual-grid-table.riot';
import Listview from '#renderer/common/listview.riot';
import ModalDialog from '#renderer/common/modal-dialog.riot';

import { getListViewLogic, getGardTableLogic } from '#renderer/common/logic.js';
const listViewLogic = getListViewLogic();
const gridTableLogic = getGardTableLogic();

/**
 * 
 * @param {string} mylistId 
 * @returns {boolean}
 */
function checkMylistId(mylistId){
     return /^(mylist|user)(\/\d+)$/.test(mylistId);
}

/** @type {MylistViewComponent} */
export default {
    ...listViewLogic,
    ...gridTableLogic,

    state:{
        ...listViewLogic.state,
        ...gridTableLogic.state,

        isCurrentFav: false,
        mylistDescription: "",
        /** @type {import('#types/events.js').DialogEmitter} */
        dialogEmitter: mitt(),
    },

    components: {
        'virtual-grid-table': VirtualGridTable,
        'listview': Listview,
        'modal-dialog': ModalDialog
    },

    getGridItemInfos(id){
        const item = this.gridTableItems.get(id);
        if(!item){
            return [];
        }
        return [
            `動画ID: ${item.video_id}`,
            `動画時間: ${item.length}`,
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
    
    onBeforeMount(props) {  
        listViewLogic.onBeforeMount.call(this, props);

        this.listActions.click = async (index) => {
            const item = this.state.parentItems[index];
            const mylistId = item.mylist_id;
            const mylistPage = await this.getMylistPage(mylistId);
            if(mylistPage){
                await this.setMylistPage(mylistPage);
            }
        };
        this.listActions.getIconClass = (index) => {
            return 'fas fa-square';
        };
        const listDeleteFunc = this.listActions.delete;
        this.listActions.delete = async (index) => {
            const item = this.state.parentItems[index];
            const mylistId = item.mylist_id;

            listDeleteFunc(index);

            const exists = await window.electronAPI.invoke('mylist:existsSaved', mylistId);
            if(!exists){
                return;
            }
            const ret = await window.electronAPI.invoke(
                'showMsgBox', 'okCancel', '保存データがあります。削除しますか?');
            if(!ret){
                return;
            }
            const error = await window.electronAPI.invoke('mylist:deleteSavedPage', mylistId);
            if(error){
                await window.electronAPI.invoke(
                    'showErrorMsgBox', `保存データ削除失敗: ${error.message}`);
            }
        };       
        this.listActions.itemUpdated = async() => {
            window.electronAPI.invoke(
                'mylist:saveItems', this.state.parentItems);
        };

        window.electronAPI.on('event:library:addItem', (item) => {
            const videoId = item.video_id;
            for (const row of this.state.tableRows) {
                if(row.id === videoId){
                    row.saved = true;
                    break;
                }
            }
            this.update(); 
        });

        window.electronAPI.on('event:library:deleteItem', (videoId) => {
            for (const row of this.state.tableRows) {
                if(row.id === videoId){
                    row.saved = false;
                    break;
                }
            }
            this.update(); 
        });
        window.electronAPI.on('download:addItem', async(item) => {
            const videoId = item.video_id;
            for (const row of this.state.tableRows) {
                if(row.id === videoId){
                    row.download = true;
                    break;
                }
            }
            this.update();  
        });
        window.electronAPI.on('download:deleteItem', (videoId) => {
            for (const row of this.state.tableRows) {
                if(row.id === videoId){
                    row.saved = false;
                    break;
                }
            }
            this.update();
        });

        // main_obs.on("mylist:load-mylist", async(mylist_id)=> {
        //     this.setMylistID(mylist_id);
        //     try {
        //         if(await this.existMylist(mylist_id)){
        //             await this.setMylist(await window.electronAPI.invoke('mylist:getPage', mylist_id)); 
        //         }else{
        //             await this.getMylist(mylist_id);
        //         }
        //         // main_obs.trigger("mylist:sidebar:select-item", { mylist_id });
        //     } catch (error) {
        //         if(!error.cancel){
        //             logger.error(error);
        //             await window.electronAPI.invoke('showErrorMsgBox', error.message);
        //         }
        //     }   
        // });

        this.loadItems();
    },
    onMounted() {
    },
    async loadItems() {
        /** @type {GridTableColumn[]} */
        const columns = [
            { key: 'thumbImg', label: 'サムネイル', width: 200 },
            { key: 'title', label: '名前', width: 200 },
            { key: 'command', label: '操作', width: 100 },
            { key: 'info', label: '情報', width: 100 },
            { key: "description", label: "説明", width: 100},
            { key: "date", label: "投稿日", width: 100},
            { key: "length", label: "時間", width: 100}
        ];
        this.gridTableItems = new Map();
        
        const items = await window.electronAPI.invoke('mylist:getItems');
        this.update({
            columns: columns,
            parentItems: items
        });
    },
    getInputMylistId(){
        const elem = (/** @type {HTMLInputElement} */ (this.$('.mylist-input')));
        return elem.value;
    },
    setInputMylistId(id){
        const elem = (/** @type {HTMLInputElement} */ (this.$('.mylist-input')));
        elem.value = id;
    },
    /**
     * 
     * @param {MyListPage} mylistPage 
     */
    async setMylistPage(mylistPage){
        const video_ids = await window.electronAPI.invoke('download:getMarkedIds');

        /** @type {GridTableItem[]} */
        const tableRows = [];
        for (const item of mylistPage.items) {
            const videoId = item.video_id;
            const saved = await window.electronAPI.invoke('library:exists', videoId);
            const download = video_ids.includes(videoId);
            tableRows.push({
                id: videoId,
                saved: saved,
                download: download
            });
        } 
        this.gridTableItems = new Map();
        for (const item of mylistPage.items) {
            const videoId = item.video_id;
            this.gridTableItems.set(videoId, item);
        }

        this.setInputMylistId(mylistPage.mylist_id);
        const isCurrentFav = this.hasMylistIdListItem(mylistPage.mylist_id);
        this.update({
            mylistDescription: mylistPage.description,
            isCurrentFav: isCurrentFav,
            tableRows: tableRows
        });
    },

    async getMylistPage(mylistId){
        const saved = await window.electronAPI.invoke('mylist:existsSaved', mylistId);
        if(saved){
            const result = await window.electronAPI.invoke('mylist:getSavedPage', mylistId);
            if(result.error){
                await window.electronAPI.invoke('showErrorMsgBox', 
                    `${result.error.message}:${result.error.stack}`);
                return null;
            }
            const mylistPage = result.result;
            return mylistPage || null;
        }else{
            const nicoMylist = new NicoMylist();
            this.state.dialogEmitter.emit('dialog:open', {
                showok: false,
                showcancel: true,
                message: "取得中..."
            });
            this.state.dialogEmitter.on('dialog:cancel', () => {
                nicoMylist.cancel();
            });
            /** @type {MyListPage|null} */
            let mylistPage = null;
            try {
                mylistPage = await nicoMylist.getMylistPage(mylistId);
            } catch (error) {
                const nError = /** @type {Error} */ (error);
                await window.electronAPI.invoke('showErrorMsgBox', 
                    `${nError.message}:${nError.stack}`);
            } finally {
                this.state.dialogEmitter.emit('dialog:close');
            }
            return mylistPage;
        }
    },
    hasMylistIdListItem(mylistId) {
        const mylistIds = this.state.parentItems.map(item => item.mylist_id)
        return mylistIds.includes(mylistId);
    },
    async onkeydownMylistInput(e) { 
        if(e.code.toLowerCase() !=="enter"){
            return;
        }
        const mylistId = this.getInputMylistId();
        if(!checkMylistId(mylistId)){
            await window.electronAPI.invoke('showErrorMsgBox', `${mylistId}は不正なID`);
            return;
        }
        const mylistPage = await this.getMylistPage(mylistId);
        if(mylistPage){
            await this.setMylistPage(mylistPage);
        }
    },
    async onclickAddMylistItem() {
        const mylistId = this.getInputMylistId();
        if(this.hasMylistIdListItem(mylistId)){
            return;
        }
        
        const nicoMylist = new NicoMylist();
            this.state.dialogEmitter.emit('dialog:open', {
            showok: false,
            showcancel: true,
            message: "更新中..."
        });
        this.state.dialogEmitter.on('dialog:cancel', () => {
            nicoMylist.cancel();
        });
        try {
            const mylistItem = await nicoMylist.getMylistItem(mylistId);
            const items = [...this.state.parentItems];
            items.push(mylistItem);
            this.update({
                parentItems: items
            });
        } catch (error) {
            const nError = /** @type {Error} */ (error);
            // logger.error(error);
            await window.electronAPI.invoke('showErrorMsgBox', nError.message);
        }
        this.state.dialogEmitter.emit('dialog:close');
    }
};
