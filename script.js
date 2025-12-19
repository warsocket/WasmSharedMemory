import { setupWasm } from "./SetupWasm.mjs";

const X = 1920;
const Y = 1080;
const THREADS = 32; //32 is max without rearranging wasm memory again (zstack-size, global-base etc)


document.addEventListener("DOMContentLoaded", main)
let memory
let wasm 

let workers = []
let ptr
let imageDataBuffer
let imageDataLocal = new ImageData(1920,1080)

let round = 0
let ctx
let imageData




async function message(m){

}

function step(worker, n){
    return new Promise(resolve => {

        worker.onmessage = (m) => {
            worker.onmessage = null
            resolve(true)
        }

        worker.postMessage({round:n}) //jsut aping to go

    })
}

function initWorker(threadId, memory) {
    return new Promise(resolve => {
        const worker = new Worker("worker.js", { type: "module" });

        worker.onmessage = () => {
            worker.onmessage = null
            resolve(worker)
        }

        worker.postMessage({ threadId: threadId, stack: 0x10000 * (threadId + 1), memory: memory })

    })
}

async function main(){
    //setup canvas
	cvs.width = X;
	cvs.height = Y;

	cvs.style.maxWidth=`${X}px`;
	cvs.style.maxHeight=`${Y}px`;

    ctx = cvs.getContext("2d")


    const PAGES_PER_MB = 16;
    const FULL_HD_DIB = PAGES_PER_MB*8 //full hd dib 1920*1080*4=8.294.400 is just shy of 8mb 1024*1024*8=8.388.608

    memory = new WebAssembly.Memory({
        initial: FULL_HD_DIB + 32, //reserve space for 32 thresads (full size = 32x thread stack + imageDate)
        maximum: FULL_HD_DIB + 32 + PAGES_PER_MB*32,
        shared: true, // Important, This makes memory a SharedArrayBuffer (instead of a default arraryBuffer)
    });


    wasm = await setupWasm(memory)

    ptr = wasm.instance.exports.dib_ptr()
    imageDataBuffer = new Uint8ClampedArray(memory.buffer, ptr, 1920 * 1080 * 4)


    //setup workers
    workers = await Promise.all(
        Array.from({ length: THREADS }, (_, i) => initWorker(i, memory))
    )

    //start looping
    requestAnimationFrame(raf)

}
let t1 = 0
async function raf(t){
    let tx =  t - t1
    t1=t
    requestAnimationFrame(raf)
    if (tx > 1000) return


    await Promise.all(
        workers.map( (w,_) => step(w,round) )
    )

    imageDataLocal.data.set(imageDataBuffer)
    ctx.putImageData(imageDataLocal,0,0)

    round += 1
}

