
/** @type {SettingViewComponent} */
export default {
    setInputValue(selector, value) { 
        const elm = /** @type {HTMLInputElement} */ (this.$(selector));
        elm.value = value;
    },
    getInputValue(selector) { 
        const elm = /** @type {HTMLInputElement} */ (this.$(selector));
        return elm.value;
    },
    setCheckValue(selector, value) {      
        const elm = /** @type {HTMLInputElement} */ (this.$(selector));
        elm.checked = value;
    },
    onMounted() {
        this.setupConfigValues();
    },
    async setupConfigValues(){
        const config = await window.electronAPI.invoke('config:get');
        this.setInputValue(".data-dir-input", config.data_dir || ''); 
        this.setInputValue(".download-dir-input", config.download.dir || '');  
        this.setInputValue(".ffmpeg-path-input", config.ffmpeg_path || ''); 
        this.setCheckValue(".user_icon_cache", true);   
    },
    async onclickSelectDataDir() {
        const dir = await window.electronAPI.invoke('showSelectFolderDialog');
        if(!dir){
            return;
        }
        this.setInputValue(".data-dir-input", dir);
        await window.electronAPI.invoke('config:set', 'data_dir', dir);
    },
    async onclickSelectDownloadDir() {
        const dir = await window.electronAPI.invoke('showSelectFolderDialog');
        if(!dir){
            return; 
        }
        this.setInputValue(".download-dir-input", dir);
        const configDownload = (await window.electronAPI.invoke('config:get')).download;
        configDownload.dir = dir;
        await window.electronAPI.invoke('config:set', 'download', configDownload);
    },
    async onclickSelectffmpegPath() {
        const filePath = await window.electronAPI.invoke('showSelectFileDialog');
        if(!filePath){
            return;
        }
        this.setInputValue(".ffmpeg-path-input", filePath);
        await window.electronAPI.invoke('config:set', 'ffmpeg_path', filePath);
    }
};
