
/** @type {ListViewComponent} */
export default {
    state: {
        items:[],
        selectedIndex: null
    },
    timerId: undefined,

    onBeforeUpdate(props, state){
        const items = props.items.map(user => ({
            ...user,
            id: Symbol('user_id') // 一意の識別子を生成
        }));
        this.state.items = items;
    },
    onUpdated(props, state){
        if (this.state.selectedIndex !== null) {
            const elems = this.$$('.tg-item-body');
            const index = this.state.selectedIndex;
            if(isValidIndex(elems, index)){
                elems[index].focus();
            }
        }
    },
    getListItemElem(index){
        const elems = this.$$('.listview-item');
        return elems[index];
    },
    moveItem(fromIndex, toIndex){
        const elems = this.$$('.listview-item');
        let moveToIndex = toIndex;
        if(toIndex < 0){
            moveToIndex = 0;
        }
        if(toIndex > elems.length - 1){
            moveToIndex = elems.length - 1;
        }
        this.props.actions.move(fromIndex, moveToIndex); 
        this.update({
            selectedIndex: moveToIndex
        });
    },
    async showContextMenu(e, index) {
        e.preventDefault();
        e.stopPropagation();
        const cmd = await window.electronAPI.invoke('listView:showContextMenu');
        if(cmd === 'toggleMark'){
            const marked = this.state.items[index].marked;
            this.props.actions.changeMark(index, !marked);
            this.props.actions.itemUpdated();
        }
    },
    onItemKeyDown(e, index){
        if(e.repeat) return;
        if(e.shiftKey){
            let move = 0;
            if(e.key === 'ArrowUp'){
                move = -1;
            }
            if(e.key === 'ArrowDown'){
                move = 1;
            }
            if(move !== 0){
                e.preventDefault();
                clearTimeout(this.timerId); 
                this.moveItem(index, index + move);
                this.timerId = setTimeout(() => {
                    this.props.actions.itemUpdated();
                }, 500);     
            }
        }
    },

    getItemIconClass(index){
        return this.props.actions.getIconClass(index);
    },
    onItemClick(e, index){
        this.update({
            selectedIndex: index
        });
        if(e.shiftKey){
            return;
        }
        if (!this.props.actions.click) {
            return;
        }
        this.props.actions.click(index);
    },
    async onItemDelete(index){
        if (!this.props.actions.delete) {
            return;
        }
        const ret = await window.electronAPI.invoke('showMsgBox', 'okCancel', '削除しますか?');
        if(ret){
            this.props.actions.delete(index);
            this.props.actions.itemUpdated();
        }
    }
};

/**
 * 
 * @param {any[]} array 
 * @param {number} index 
 * @returns {boolean}
 */
function isValidIndex(array, index){
    return index>=0 && index < array.length;
}