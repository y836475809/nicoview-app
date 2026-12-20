import * as time_format from "#lib/time-format.js";

import Listview from '#renderer/common/listview.riot';

import { getListViewLogic } from '#renderer/common/logic.js';
const listViewLogic = getListViewLogic();


/** @type {BookmarkComponent} */
export default {
    ...listViewLogic,

    state:{
        ...listViewLogic.state,
    },

    components: {
        'listview': Listview,
    },

    onBeforeMount(props) {
        listViewLogic.onBeforeMount.call(this, props);

        this.listActions.click = (index) => {
            const item = this.state.parentItems[index];
            const videoId = item.video_id;
            window.electronAPI.invoke('player:play', videoId, false);
        };
        this.listActions.getIconClass = (index) => {
            return 'fas fa-bookmark fa-lg';
        };
        this.listActions.itemUpdated = () => {
            window.electronAPI.invoke(
                'bookmark:saveItems', this.state.parentItems);
        };
        
        window.electronAPI.on('bookmark:additem', (item) => {
            const items = [...this.state.parentItems];
            items.push(item); 
            this.update({
                parentItems: items
            });

            window.electronAPI.invoke(
                'bookmark:saveItems', items);
        });
    },
    onMounted(props, state) {
        this.loadItems();
    },
    getTitle(item) {
        const { title, time } = item;
        if(time>0){
            return `[${time_format.toTimeString(time)}] ${title}`;
        }else{
            return title;
        }
    },
    async loadItems(){
        const items = await window.electronAPI.invoke('bookmark:getItems');
        this.update({
            parentItems: items
        });
    }
}; 