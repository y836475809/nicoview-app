import mitt from 'mitt';
import { MakeNicoSearchUrl, NicoSearch } from "#lib/nico-search.js";
import { logger } from "#lib/logger.js";
import * as TimeFormat from "#lib/time-format.js";
import { setGridTableConfig } from '#renderer/common/util.js';
import emitter from '#renderer/main/events.js';

import VirtualGridTable from '#renderer/common/virtual-grid-table.riot';
import Listview from '#renderer/common/listview.riot';
import ModalDialog from '#renderer/common/modal-dialog.riot';

import { getListViewLogic, getGardTableLogic } from '#renderer/common/logic.js';
const listViewLogic = getListViewLogic();
const gridTableLogic = getGardTableLogic();


/** @type {NicoSearchViewComponent} */
export default {
    ...listViewLogic,
    ...gridTableLogic,

    state:{
        ...listViewLogic.state,
        ...gridTableLogic.state,

        pagination: {
            currentPageNum: 1,
            totalPageNum: 0,
            searchHitNum: 0
        },
        searchParams: {
            sortKind: 'startTime',
            sortOrder:'-',
            target: 'tag'
        },
        dialogEmitter: mitt(),
        dummyId: '-1000',
    },

    nico_search: null,
    doSearch: false,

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
            `動画ID: ${item.videoId}`,
            `再生数: ${item.viewCounter.toLocaleString()}`,
            `コメント数: ${item.commentCounter.toLocaleString()}`,
            `動画時間: ${TimeFormat.toTimeString(item.playTime)}`,
        ];
    },
    getCmdParam(item, target){
        if(target === 'videoId'){
            return item.videoId;
        }
        if(target === 'title'){
            return item.title;
        }
        if(target === 'thumbnailUrl'){
            return item.thumbnailUrl;
        }
        return '';
    },
    
    onChangeSearchSortKind(value){
        const searchParams = {
            ...this.state.searchParams
        };
        searchParams.sortKind = value;
        this.update({
            searchParams: searchParams
        });
    },
    onChangeSearchSortOrder(value){
        const searchParams = {
            ...this.state.searchParams
        };
        searchParams.sortOrder = value;
        this.update({
            searchParams: searchParams
        });
    },
    onChangeSearchTarget(value){
        const searchParams = {
            ...this.state.searchParams
        };
        searchParams.target = value;
        this.update({
            searchParams: searchParams
        });
    },
    getNicoSearchParams(){
        const inputElem = this.getSearchInputElem();
        const query = inputElem.value;
        const searchParams = this.state.searchParams;
        return {
            query: query,
            sortKind: searchParams.sortKind,
            sortOrder: searchParams.sortOrder,
            target: searchParams.target,
        };
    },
    setNicoSearchParams(item){
        const inputElem = this.getSearchInputElem();
        inputElem.value = item.query;
        const searchParams = {
            ...this.state.searchParams
        };
        searchParams.sortKind = item.sort_name;
        searchParams.sortOrder = item.sort_order;
        searchParams.target = item.search_target;
        this.update({
            searchParams: searchParams
        });
    },

    onChangePageInput(e){
        const pagination = {...this.state.pagination};
        if(!e.target){
            return;
        }
        pagination.currentPageNum = Number(e.target.value);
        this.update({
            pagination: pagination
        });
    },
    async onMovePage(move){
        const pagination = {...this.state.pagination};
        const totalPageNum = pagination.totalPageNum;
        let currentPageNum =  pagination.currentPageNum + move;
        if(currentPageNum < 1){
            currentPageNum = 1;
        }
        if(currentPageNum > totalPageNum){
            currentPageNum = totalPageNum;
        }
        pagination.currentPageNum = currentPageNum;
        this.update({
            pagination: pagination
        });

        await this.search();
    },

    async onBeforeMount(props) {
        listViewLogic.onBeforeMount.call(this, props);

        this.nicoSearchSelects = {
            sortKinds: [
                {label: '投稿日', value:'startTime'},
                {label: '再生数', value:'viewCounter'},
                {label: 'コメント', value:'commentCounter'},
            ],
            sortOrders: [
                {label: '降順↓', value:'-'},
                {label: '昇順↑', value:'+'},   
            ],
            targets: [
                {label: 'タグ', value:'tag'},
                {label: 'キーワード', value:'keyword'},
            ]
        };
        this.state.searchParams = {
            sortKind: 'startTime',
            sortOrder: '-',
            target: 'keyword',
        };

        this.nico_search = new NicoSearch();

        window.electronAPI.on('download:addItem', async (item) => {
            for (const row of this.state.tableRows) {
                if(row.id === item.video_id){
                    row.download = true;
                    break;
                }
            }
            this.update();
        });
        window.electronAPI.on('download:deleteItem', async (videoId) => {
            for (const row of this.state.tableRows) {
                if(row.id === videoId){
                    row.download = false;
                    break;
                }
            }
            this.update();  
        });
        window.electronAPI.on('event:library:deleteItem', async (videoId) => { 
            for (const row of this.state.tableRows) {
                if(row.id === videoId){
                    row.saved = false;
                    break;
                }
            }
            this.update(); 
        });

        this.listActions.click = (index) => {
            const item = this.state.parentItems[index];
            this.setNicoSearchParams(item);

            // reset 1page
            const pagination = {...this.state.pagination};
            pagination.currentPageNum = 1;
            this.update({
                pagination: pagination
            });
            this.search();
        };
        this.listActions.getIconClass = (index) => {
            const item = this.state.parentItems[index];
            const search_target = item.search_target;
            if(search_target == "keyword"){
                return "fas fa-ellipsis-h item-icon";
            }
            if(search_target == "tag"){
                return "fas fa-tag fa-lg item-icon";
            }
            return 'fas fa-square item-icon';
        };
        this.listActions.itemUpdated = () => {
            window.electronAPI.invoke(
                'nicoSearch:saveItems', this.state.parentItems);
        };
        // main_obs.on("search:search-tag", async (args)=> {
        //     /** @type {{query:string, search_target:string}} */
        //     const { query, search_target } = args;
        //     const elm = this.getSearchInputElm();
        //     elm.value = query;
        //     this.nico_search_params.target(search_target);
        //     this.nico_search_params.query(query);
            
        //     this.setSearchState(null, null, search_target);

        //     await this.search();
        // });

        // main_obs.on("search:search", async (args)=> {
        //     /** @type {NicoSearchParamsItem} */
        //     const cond = args;
        //     const { query, sort_order, sort_name, search_target, page } = cond;
        //     const elm = this.getSearchInputElm();
        //     elm.value = query;
        //     this.nico_search_params.target(search_target);
        //     this.nico_search_params.query(query);
        //     this.nico_search_params.sortName(sort_name);
        //     this.nico_search_params.sortOder(sort_order);
        //     this.nico_search_params.page(page);
            
        //     this.setSearchState(sort_name, sort_order, search_target);
        //     this.pagination_obs.trigger("set-page-num", { page_num:page });

        //     await this.search();
        // });

        emitter.on('search:move-page', (move) => {
            if(!this.canSearch()){
                return;
            }
            this.onMovePage(move);
        });
    },
    onMounted() {
        this.loadItems();
    },
    async loadItems(){
        /** @type {GridTableColumn[]} */
        const columns = [
            { key: 'thumbImg', label: 'サムネイル', width: 200 },
            { key: 'title', label: '名前', width: 200 },
            { key: 'command', label: '操作', width: 100 },
            { key: 'info', label: '情報', width: 100 },
            { key: 'pubAt', label: '投稿日', width: 100 },
            { key: 'tags', label: 'タグ', width: 100 },
        ];
        
        const config = await window.electronAPI.invoke('config:get');
        const configCols = config.search_nico_grid.columns;
        setGridTableConfig(configCols, columns);

        const searchItems = await window.electronAPI.invoke('nicoSearch:getItems');
        this.update({
            parentItems: searchItems,
            columns: columns,
        });
    },
    getSearchInputElem() {
        const elem = (/** @type {HTMLInputElement} */ (this.$(".searchQuery")));
        return elem;
    },
    canSearch() {
        return !this.doSearch;
    },
    async search() {
        const context = 'nicoview-app'; // TODO
        const params = this.getNicoSearchParams();
        const page = this.state.pagination.currentPageNum;
        const mkUrl = new MakeNicoSearchUrl(params, page, context);
        if(mkUrl.isQueryEmpty()){
            return;
        }

        if(!this.canSearch()){
            return;
        }
        
        this.state.dialogEmitter.emit('dialog:open', {
            showok: false,
            showcancel: true,
            message: "検索中..."
        });
        this.state.dialogEmitter.on('dialog:cancel', () => {
            this.onCancelSearch();
        });
        this.doSearch = true;
        try {
            const url = mkUrl.getUrl();
            const limit = mkUrl.getLimit();
            const search_result = await this.nico_search.search(url, page, limit);
            this.setData(search_result);
        } catch (error) {
            if(!error.cancel){
                logger.error(error);
                await window.electronAPI.invoke('showErrorMsgBox', error.message);
            }
        }
        
        this.state.dialogEmitter.emit('dialog:close');
        this.doSearch = false;

        const elm = this.getSearchInputElem();
        elm.focus();
    },
    onCancelSearch() {
        this.nico_search.cancel();
        this.doSearch = false;
    },
    async setData(search_result) {     
        const page_info = search_result.page_ifno;
        const search_list = search_result.list;
        const { page_num, total_page_num, search_result_num } = page_info;

        const pagination = {...this.state.pagination};
        pagination.totalPageNum = total_page_num;
        pagination.searchHitNum = search_result_num;

        const video_ids = await window.electronAPI.invoke('download:getMarkedIds');
        /** @type {GridTableItem[]} */
        const tableRows = [];
        for (const item of search_list) {
            const videoId = item.contentId;
            const saved = await window.electronAPI.invoke('library:exists', videoId);
            const download = video_ids.includes(videoId);
            tableRows.push({
                id: item.contentId,
                saved: saved,
                download: download
            });
        }
        tableRows.push({id: this.state.dummyId});

        this.gridTableItems = new Map();
        for (const value of search_list) {
            const videoId = value.contentId;
            const tags = value.tags.split(/\s+/).filter(v=>v!=='');
            this.gridTableItems.set(videoId, {
                thumbnailUrl: value.thumbnailUrl,
                videoId: value.contentId,
                title: value.title,
                viewCounter: value.viewCounter,
                commentCounter: value.commentCounter,
                playTime: value.lengthSeconds,
                pubAt: value.startTime,
                tags: tags
            });
        } 

        this.update({
            pagination: pagination,
            tableRows: tableRows
        });
    },
    async onclickSearch(){
        await this.search();
    },
    async onkeydownInput(e){
        if(e.code.toLowerCase()=="enter"){
            await this.search();
        }
    },
    onclickAddSearch() {
        const params = this.getNicoSearchParams();
        if(!params.query){
            return;
        }

        /** @type {NicoSearchItem} */
        const cond = {
            title: params.query,
            query: params.query,
            sort_name: params.sortKind,
            sort_order: params.sortOrder,
            search_target: params.target,
            marked: false
        };
        
        const items = [...this.state.parentItems];
        items.push(cond);
        this.update({
            parentItems: items
        });

        window.electronAPI.invoke(
            'nicoSearch:saveItems', items);
    }
};
