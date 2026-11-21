/** @type {GridTablewComponent} */
export default {
    state: {
        totalHeight:0,
        scrollTop: 0,
        columns: [],
        visibleRows: [],
        
        selectedId: null,
    },
    
    lastRows: [],

    onBeforeMount(props, state) {
        this.state.scrollTop = 0;
        this.state.columns = (props.columns || []).map(col => ({
            ...col,
            width: col.width || 150
        }));
        this.lastRows = props.rows;
        this.updateVisibleRows(props, state, 400);
    },

    onMounted(props, state) {
        const viewport = this.$('.js-vgt-viewport');
        if (viewport) {
            this.updateVisibleRows(this.props, this.state, viewport.clientHeight);
            this.update();
        }

        // ResizeObserverの初期化
        this.resizeObserver = new ResizeObserver((entries) => {
            let isChanged = false;

            for (const entry of entries) {
                // data-index から、どの列がリサイズされたかを特定
                const indexStr = entry.target.getAttribute('data-index');
                if (indexStr === null) continue;

                const index = parseInt(indexStr, 10);
                // 変更後の横幅（border-boxの幅）を取得
                const newWidth = Math.round(entry.borderBoxSize ? entry.borderBoxSize[0].inlineSize : entry.contentRect.width);

                // 前回の幅と異なっていれば state を更新
                if (this.state.columns[index] && this.state.columns[index].width !== newWidth) {
                    this.state.columns[index].width = newWidth;
                    isChanged = true;
                }
            }

            // 幅が変わった場合のみ、Riotの画面更新をかける（パフォーマンス最適化）
            if (isChanged) {
                this.update();
            }
        });
        
        // すべてのヘッダ要素（.vgt-th）を監視対象に登録
        const thElements = this.$$('.vgt-th');
        thElements.forEach(el => this.resizeObserver.observe(el));
    },

    onBeforeUpdate(props, state) {
        const viewport = this.$('.js-vgt-viewport');
        const currentHeight = viewport ? viewport.clientHeight : 400;
        if (this.lastRows !== props.rows) {
            if(props.scrollPosReset && viewport){
                viewport.scrollTop = 0;
                this.state.scrollTop = 0;
            }
            this.lastRows = props.rows;
        }
        this.updateVisibleRows(props, state, currentHeight);
    },

    onUnmounted() {
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
        }
    }, 
    onItemClick(id){
        this.update({
            selectedId: id
        });
    },
    onContextMenu(e, id){
        e.stopPropagation();
        this.update({
            selectedId: id
        });
        if (this.props.onContextMenu) {
            this.props.onContextMenu(id);
        }
    },
    onScroll(e) {
        const target = (/** @type {HTMLElement} */ (e.target));
        this.state.scrollTop = target.scrollTop;

        const headerRow = this.$('.js-vgt-header');
        if (headerRow) {
            headerRow.scrollLeft = target.scrollLeft;
        }

        if (this.scrollAnimationFrame) {
            cancelAnimationFrame(this.scrollAnimationFrame);
        }

        // パフォーマンスのためのアニメーションフレーム同期
        this.scrollAnimationFrame = requestAnimationFrame(() => {
            this.updateVisibleRows(this.props, this.state, target.clientHeight);
            this.update();
        });
    },

    updateVisibleRows(props, state, viewportHeight) {
        const rows = props.rows || [];
        const rowHeight = props.rowHeight || 40;
        const bufferCount = props.bufferCount || 5;

        state.totalHeight = rows.length * rowHeight;

        const totalVisible = Math.ceil(viewportHeight / rowHeight);
        const triggerIndex = Math.floor(state.scrollTop / rowHeight);

        const startIndex = Math.max(0, triggerIndex - bufferCount);
        const endIndex = Math.min(rows.length - 1, triggerIndex + totalVisible + bufferCount);

        state.visibleRows = [];
        for (let i = startIndex; i <= endIndex; i++) {
            state.visibleRows.push({
                id: rows[i].id,
                index: i,
                top: i * rowHeight,
                data: rows[i]
            });
        }
    }
};
