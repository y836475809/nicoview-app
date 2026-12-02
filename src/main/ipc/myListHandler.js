import { ipcMain } from 'electron';
import path from "path";
import { Store } from "#lib/store.js";
import { NicoMylistStore } from "#lib/nico-mylist-store.js";

/**
 * @param {import('#lib/config.js').Config} config 
 * @param {MySend} sendMain 
 */
export function registerMyListHandlers(config, sendMain){
    /** @type {MyIpcMain} */
    const myIpcMain = ipcMain;

    const dataDir = config.get().data_dir;
    if(!dataDir){
        throw new Error(`dataDir is null`);
    }
    const store = new Store(dataDir);

    myIpcMain.handle('mylist:getItems', async (event) => {
        const name = 'mylist';
        if(!store.has(name)){
            await store.load(name);
        }
        return store.getItems(name);
    });
    myIpcMain.handle('mylist:saveItems', async (event, items) => {
        const name = 'mylist';
        store.setItems(name, items);
        await store.save(name);
    });

    const mylistDir = path.join(dataDir, 'mylist');
    const nicoMylistStore = new NicoMylistStore(mylistDir);
    
    myIpcMain.handle('mylist:existsSaved', async (event, mylistId) => {
        return nicoMylistStore.exists(mylistId);
    });
    myIpcMain.handle('mylist:getSavedPage', async (event, mylistId) => {
        try {
            const mylistPage = await nicoMylistStore.getPage(mylistId);
            return {
                result: mylistPage
            };      
        } catch (error) {
            const nError = /** @type {Error} */ (error);
            return {
                error: {
                    name: nError.name,
                    message: nError.message,
                    stack: nError.stack || 'nicoMylistStore.getPage'
                }
            }; 
        }
    });
    myIpcMain.handle('mylist:deleteSavedPage', async (event, mylistId) => {
        try {
            nicoMylistStore.delete(mylistId);
            return null;
        } catch (error) {
            const nError = /** @type {Error} */ (error);
            return {
                name: nError.name,
                message: nError.message,
                stack: nError.stack || 'nicoMylistStore.delete'
            }; 
        }
    });
    myIpcMain.handle('mylist:savePage', async (event, mylistId, xml) => {
        try {
            nicoMylistStore.savePage(mylistId, xml);
            return null;
        } catch (error) {
            const nError = /** @type {Error} */ (error);
            return {
                name: nError.name,
                message: nError.message,
                stack: nError.stack || 'nicoMylistStore.delete'
            }; 
        }
    });
    myIpcMain.handle('mylist:saveThumbnail', async (event, mylistId, videoId, arrayBuffer) => {
        try {
            nicoMylistStore.saveThumbnail(mylistId, videoId, arrayBuffer);
            return null;
        } catch (error) {
            const nError = /** @type {Error} */ (error);
            return {
                name: nError.name,
                message: nError.message,
                stack: nError.stack || 'nicoMylistStore.delete'
            }; 
        }
    });
}
