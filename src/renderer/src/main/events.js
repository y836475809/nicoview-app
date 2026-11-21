import mitt from 'mitt';

/** @type {import('@/types/events.js').MainEmitter} */
const emitter = mitt();
export default emitter;
