
/** @type {ListViewComponent} */
export default {
    state: {
        items:[],
        selectedIndex: null
    },
    moveFromTop: 0,
    moveToIndex: null,

    onBeforeUpdate(props, state){
        const items = props.items.map(user => ({
            ...user,
            id: Symbol('user_id') // 一意の識別子を生成
        }));
        this.state.items = items;
    },
    onUpdated(props, state){
        if(this.moveToIndex !== null){
            const el = this.getListItemElem(this.moveToIndex);
            const curTop = el.getBoundingClientRect().top;
            const deltaY = this.moveFromTop - curTop;
            el.style.transform = `translateY(${deltaY}px)`;
            el.style.transition = 'none';
            setTimeout(() => {
                el.style.transform = '';
                el.style.transition = 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)';
            }, 200);
        }
        this.moveToIndex = null;
    },
    getListItemElem(index){
        const elems = this.$$('.listview-item');
        return elems[index];
    },
    moveItem(fromIndex, toIndex){
        const elems = this.$$('.listview-item');
        this.moveToIndex = toIndex;
        if(toIndex < 0){
            this.moveToIndex = 0;
        }
        if(toIndex > elems.length - 1){
            this.moveToIndex = elems.length - 1;
        }
        this.moveFromTop = elems[fromIndex].getBoundingClientRect().top;
        this.props.actions.move(fromIndex, this.moveToIndex); 
    },
    async showContextMenu(e, index) {
        e.preventDefault();
        e.stopPropagation();
        const cmd = await window.electronAPI.invoke('listView:showContextMenu');
        if(cmd === 'itemMoveUp1'){
            this.moveItem(index, index - 1);
        }
        if(cmd === 'itemMoveUp5'){
            this.moveItem(index, index - 5);
        }
        if(cmd === 'itemMoveTop'){
            this.moveItem(index, 0);
        }
        if(cmd === 'itemMoveDown1'){
            this.moveItem(index, index + 1);
        }
        if(cmd === 'itemMoveDown5'){
            this.moveItem(index, index + 5);
        }
        if(cmd === 'itemMoveBottom'){
            this.moveItem(index, Number.MAX_SAFE_INTEGER);
        }
    },
    onItemClick(index){
        this.update({
            selectedIndex: index
        });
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
        }
    }
};