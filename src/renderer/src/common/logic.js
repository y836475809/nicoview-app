import * as TimeFormat from "#lib/time-format.js";

/**
 * 
 * @returns {ListViewLogic<any>}
 */
export function getListViewLogic(){
    return {
        state: {
            parentItems: []
        },

        listActions: {
            click: (index) => {},
            changeMark: (index, marked) => {},
            getIconClass: (index) => { return ''; },
            delete: (index) => {},
            move: (formIndex, toIndex) => {},
            itemUpdated: () => {}
        },

        onBeforeMount(props) {
            this.listActions.delete = (index) => {
                const items = [...this.state.parentItems];
                items.splice(index, 1); 
                this.update({
                    parentItems: items
                });
            };
            this.listActions.move = (formIndex, toIndex) => {
                const updatedList = [...this.state.parentItems];
                const [movedItem] = updatedList.splice(formIndex, 1);
                updatedList.splice(toIndex, 0, movedItem);
                this.update({
                    parentItems: updatedList
                });
            };
            this.listActions.changeMark = (index, marked) => {
                const item = this.state.parentItems[index];
                item.marked = marked;
                this.update();
            };
        },
    };
}

/** @type {GridTableLogic<any>} */
/**
 * 
 * @returns {GridTableLogic<any>}
 */
export function getGardTableLogic(){
    return {
        state: {
            columns: [],
            tableRows: [],
        },
        gridTableItems: new Map(),

        getGridItem(id){
            return this.gridTableItems.get(id);
        },
        getGridItemInfos(id){
            return [];
        },
        getDateString(dateNumber){
            return TimeFormat.toDateString(dateNumber);
        },
        getCmdParam(item, target){
            return '';
        },
        cmdButtonClick(id, action){
            const item = this.gridTableItems.get(id);
            if(!item){
                return;
            }
            const videoId = this.getCmdParam(item, 'videoId');
            const title = this.getCmdParam(item, 'title');
            const thumbnailUrl = this.getCmdParam(item, 'thumbnailUrl');
            if(action === 'play'){
                window.electronAPI.invoke('player:play', videoId, false);
            }
            if(action === 'playOnline'){
                window.electronAPI.invoke('player:play', videoId, true);
            }
            if(action === 'bookmark'){
                window.electronAPI.invoke('bookmark:addItem', {
                    video_id: videoId,
                    title: title, 
                    time: 0,
                    marked: false
                });
            }        
            if(action === 'stack'){
                window.electronAPI.invoke('stack:addItem', {
                    video_id: videoId,
                    title: title, 
                    thumb_img: thumbnailUrl,
                    time:0
                });
            } 
            if(action === 'download'){
                window.electronAPI.invoke('download:addItem', {
                    video_id: videoId,
                    title: title, 
                    thumb_img: thumbnailUrl,
                    state: 0
                });
            }
            if(action === 'copyVideoUrl'){
                const url = `https://www.nicovideo.jp/watch/${videoId}`;
                window.electronAPI.invoke('clipboardCopy', url);
            }
        },
    };
}
