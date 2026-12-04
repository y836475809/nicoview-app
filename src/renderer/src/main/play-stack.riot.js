import { toTimeString } from "#lib/time-format.js";


/** @type {StackViewComponent} */
export default {
    state: {
        items:[],
        isRemoving: null,
    },

    onBeforeMount() {
        window.electronAPI.on('stack:additem', async (item) => {
            await this.addItem(item);
        });
    },
    onMounted() {
        this.loaditems();
    }, 
    async loaditems(){
        const items = await window.electronAPI.invoke('stack:getItems');
        const stackListItems = items.map(item => {
            return {
                ...item,
                id: Symbol('user_id') // 一意の識別子を生成
            };
        }) ;
        this.update({
            items: stackListItems
        }); 
    },
    getTime(index){
        const item = this.state.items[index];
        const time = item.time;
        return toTimeString(time);
    },
    async saveStackItems(){
        const stackItems = this.state.items.map(item => {
            const { id, ...stackItem } = item;
            return stackItem;
        });
        await window.electronAPI.invoke('stack:saveItems', stackItems);
    },
    async addItem(item) {
        this.update({
            items: [
                {
                    ...item,
                    id: Symbol('user_id') // 一意の識別子を生成
                },
                ...this.state.items
            ]
        });
        await this.saveStackItems();
    },
    onclickItem(index) {
        const item = this.state.items[index];
        window.electronAPI.invoke('player:play', item.video_id, false);
    },
    onclickDelete(index) {
        const item = this.state.items[index];
        this.update({
            isRemoving: item.id
        });   
    },
    handleAnimationEnd(e, targetItem) {
        // 子要素のアニメーション完了イベント（バブリング）を無視し、
        // かつ削除アニメーション（collapseHeight）が終わった時だけ処理する
        if (e.target !== e.currentTarget || targetItem.id !== this.state.isRemoving) {
            return;
        }

        this.update({
            items: this.state.items.filter(item => item.id !== targetItem.id),
            isRemoving: null
        });
        this.saveStackItems();
    }
};
