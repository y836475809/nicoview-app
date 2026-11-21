
/**
 * 
 * @param {ConfigColumn[]} configColumns 
 * @param {GridTableColumn[]} gridTableColumns 
 */
export function setGridTableConfig(configColumns, gridTableColumns){
    const m = new Map();
    for (const col of configColumns) {
        m.set(col.id, col.width);
    }
    for (const col of gridTableColumns) {
        const w = m.get(col.key) || 100;
        col.width = w;
    }
}