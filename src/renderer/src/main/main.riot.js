import { MouseGesture } from "#lib/mouse-gesture.js";
import { window_obs } from "#lib/my-observable.js";
import emitter from '#renderer/main/events.js';
import DownloadList from '#renderer/main/download-list.riot';
import History from '#renderer/main/history.riot';
import Setting from '#renderer/main/setting.riot';
import Bookmark from '#renderer/main/bookmark.riot';
import PlayStack from '#renderer/main/play-stack.riot';

import LibraryContent from '#renderer/main/library-content.riot';
import SearchContent from '#renderer/main/search-content.riot';
import MyListContent from '#renderer/main/mylist-content.riot';

/** @type {MyObservable} */
const main_obs = window_obs;

/**
 * @typedef {import('riot').RiotComponent<{ message?: string }, { count: number }>} Base
 * @typedef {{ 
 *  mouse_gesture: MouseGesture
 *  toggleRightSidebarClass(elm: Element, toggle_class: string, select_class: string): void
 *  changeClass(remove_query: string, add_query: string, class_name: string): void
 *  hideRightPage(): void
 *  updateDownloadBadge(): void
 *  select_page(page_name: string): void
 * }} CustomMethods
 * @typedef {Base & CustomMethods} Composite
 * @typedef {Partial<Composite> & ThisType<Composite>} CounterComponent
 */

/**
 * @type CounterComponent2
 */
export default {
    /** @type {MouseGesture?} */
    mouse_gesture: null,

    components: {
        'download-list': DownloadList,
        'history': History,
        'setting': Setting,
        'bookmark': Bookmark,
        'play-stack': PlayStack,
        'library-content': LibraryContent,
        'search-content': SearchContent, 
        'mylist-content': MyListContent,
    },

    async onBeforeMount() {
        this.mouse_gesture = new MouseGesture();
        this.mouse_gesture.enable = true;
        main_obs.on("main:update-mousegesture-config", (args)=>{
            const { use_mouse_gesture } = args;
            this.mouse_gesture.enable = use_mouse_gesture;
        });

        this.mouse_gesture.onGesture((gesture)=>{
            const dir = this.mouse_gesture.gesture;
            const items = [...this.$$(".page-container.left > *")];
            const cu_index = items.findIndex(item=>{
                return item.style.zIndex > 0;
            });
            if(cu_index<0){
                return;
            }
            const page_name = items[cu_index].id.toLowerCase();
            if(page_name == "search" && gesture == dir.left){
                emitter.emit('search:move-page', -1);
            }
            if(page_name == "search" && gesture == dir.right){
                emitter.emit('search:move-page', 1);
            }
        });

        window.electronAPI.on('download:addItem', async (item) => {
            this.updateDownloadBadge();
        });
        window.electronAPI.on('download:deleteItem', async (videoId) => {
            this.updateDownloadBadge();
        });
        window.electronAPI.on('event:library:addItem', async (item) => {
            this.updateDownloadBadge();
        });

        main_obs.on("main:select-page", (
            /** @type {string} */ page_name)=>{
            this.select_page(page_name);
        });  

        // myapi.ipc.Search.onSearchTag((args)=>{
        //     main_obs.trigger("main:select-page", "search");
        //     main_obs.trigger("search:search-tag", args);
        // });

        // myapi.ipc.MyList.onLoad((args)=>{
        //     main_obs.trigger("main:select-page", "mylist");
        //     main_obs.trigger("mylist:load-mylist", args);
        // });
        window.electronAPI.on('mylist:loadPage', (mylistId) => {
            main_obs.trigger("main:select-page", "mylist");
            main_obs.trigger("mylist:load-mylist", mylistId);
        });
        // myapi.ipc.Library.onSearch((args)=>{
        //     const { query } = args;
        //     main_obs.trigger("main:select-page", "library");
        //     main_obs.trigger("library:search", query);
        // });
    },
    async onMounted() {
        this.select_page("library");
        this.hideRightPage();

        await this.updateDownloadBadge();
    },
    /**
     * 
     * @param {MouseEvent} e 
     */
    mousedown(e) {
        this.mouse_gesture.mouseDown(e);
    },
    /**
     * 
     * @param {MouseEvent} e 
     */
    mouseup(e) {
        this.mouse_gesture.mouseUp(e);
    },
    async updateDownloadBadge() {
        const video_ids = await window.electronAPI.invoke('download:getMarkedIds');

        const elm = this.$(".download-badge > .item-num");
        if(video_ids.length === 0){
            elm.style.display = "none";
        }else{
            elm.style.display = "";
            elm.innerHTML = video_ids.length;
        }
    },
    changeClass(remove_query, add_query, class_name) {
        const elms = this.$$(remove_query);
        elms.forEach(elm => {
            elm.classList.remove(class_name);
        });
        const elm = this.$(add_query);
        elm?.classList.add(class_name);
    },
    /**
     * 
     * @param {string} page_name 
     */
    select_page(page_name){
        Array.from(this.$$(".page-container.left > *"), 
            (elm) => {
                elm.style.zIndex = 0;
            });
        const page = this.$(`#${page_name}`);
        page.style.zIndex = 1;

        this.changeClass(
            ".main-sidebar.left > .button", 
            `.${page_name}-button`, 
            "select-button");

        this.changeClass(
            ".main-sidebar.left i.fas", 
            `.${page_name}-button i.fas`, 
            "select-icon");

        this.changeClass(
            ".main-sidebar.left .button-border", 
            `.${page_name}-button > .button-border`, 
            "select-button-border");
    },
    /**
     * 
     * @param {string} page_name 
     * @param {Event} e 
     */
    onclickPageSelect(page_name, e) { // eslint-disable-line no-unused-vars
        this.select_page(page_name);
    },
    hideRightPage() { 
        Array.from(this.$$(".page-container.right > *"), 
            (elm) => {
                elm.style.zIndex = -1;
            });
    },
    /**
     * 
     * @param {HTMLElement} elm 
     * @param {string} toggle_class 
     * @param {string} select_class 
     */
    toggleRightSidebarClass(elm, toggle_class, select_class) {
        if(elm.classList.contains(toggle_class)===true){
            elm.classList.remove(toggle_class); 
        }else{
            const buttons = this.$$(`.main-sidebar.right ${select_class}`);
            buttons.forEach(btn => {
                btn.classList.remove(toggle_class); 
            });
            elm.classList.add(toggle_class); 
        } 
    },
    /**
     * 
     * @param {string} page_name 
     * @param {Event} e 
     */
    onclickTogglePage(page_name, e) {
        const page = this.$(`.${page_name}`);
        const page_zIndex = page.style.zIndex;

        this.hideRightPage();

        if(page_zIndex > 0){
            page.style.zIndex = -1;
        }else{
            page.style.zIndex = 2;
        }

        this.toggleRightSidebarClass(e.target, "select-button", ".button");

        const icon_elm = this.$(`.${page_name}-button i.fas`);
        this.toggleRightSidebarClass(icon_elm, "select-icon", "i.fas");

        const border_elm = this.$(`.${page_name}-button > .button-border`);
        this.toggleRightSidebarClass(border_elm, "select-button-border", ".button-border");
    }
};