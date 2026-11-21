import * as time_format from "#lib/time-format.js";

import Listview from '#renderer/common/listview.riot';


export default {
    state:{
        parentItems:[]
    },

    sb_button_icon:"fas fa-chevron-left",
    name: "bookmark",

    components: {
        'listview': Listview,
    },
    /**
     * 
     * @param {BookmarkItem[]} items 
     */
    resizeHeight(items){
        /** @type {HTMLElement} */
        const sidebar = this.$(".sidebar");
        /** @type {HTMLElement} */
        const content = this.$(".content");
        const item_height = 30;
        const new_height = items.length*item_height;
        sidebar.style.height = (new_height + 35) + "px";
        content.style.height = new_height + "px";
    },
    async itemClick(index){
        const item = this.state.parentItems[index];
        const videoId = item.video_id;
        window.electronAPI.invoke('player:play', videoId, false);
    },
    itemDelete(index){
        const items = [...this.state.parentItems];
        items.splice(index, 1); 
        this.update({
            parentItems: items
        });
    },
    itemMove(formIndex, toIndex){
        const updatedList = [...this.state.parentItems];
        const [movedItem] = updatedList.splice(formIndex, 1);
        updatedList.splice(toIndex, 0, movedItem);
        this.update({
            parentItems: updatedList
        });
    },
    onBeforeMount() {
        this.listActions = {
            click: (index) => this.itemClick(index),
            delete: (index) => this.itemDelete(index),
            move: (index1, index2) => this.itemMove(index1, index2)
        };

        /**
         * 
         * @param {BookmarkItem} item 
         * @returns {string}
         */
        this.getTitle = (item) => {
            const { title, time } = item;
            if(time>0){
                return `[${time_format.toTimeString(time)}] ${title}`;
            }else{
                return title;
            }
        };
        
        window.electronAPI.on('bookmark:additem', (item) => {
            const items = [...this.state.parentItems];
            items.push(item); 
            this.update({
                parentItems: items
            });
        });

        this.loadItems();
    },
    async loadItems(){
        const items = await window.electronAPI.invoke('bookmark:getItems');
        this.update({
            parentItems: items
        });
    }
}; 