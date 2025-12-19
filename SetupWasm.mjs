export async function setupWasm(memory){
    const resp =  await fetch("./target/wasm32-unknown-unknown/release/display.wasm");
    if (!resp.ok){
        console.error("Wasm module not found")
    }

    let sharedArray = new Uint8Array(memory.buffer); //The view
    // Now memory needs to be structurally cloned to each worker (ie postMesaage it to them)
    let importObject = {
        // js: {mem: js_memory}, //default place to import memory
        env:{ //default module when no name is given in rust
            memory: memory,
            console_log(ptr, len){
                const decoder = new TextDecoder()
                const str = decoder.decode(sharedArray.slice(ptr, ptr+len)) //this works because of sort of lazy evaluation of wasm object
                console.log(str)
            },
            console_log_warning(ptr, len){
                const decoder = new TextDecoder()
                const str = decoder.decode(sharedArray.slice(ptr, ptr+len)) //this works because of sort of lazy evaluation of wasm object
                console.warn(str)
            },              
            console_log_error(ptr, len){
                const decoder = new TextDecoder()
                const str = decoder.decode(sharedArray.slice(ptr, ptr+len)) //this works because of sort of lazy evaluation of wasm object
                console.error(str)
            },          
            unsafe_random: () => Math.random(),

        },
        // console, //just plainly import console module wich has function log, warm, etc (remember console.log)
    };

    const w = await WebAssembly.instantiateStreaming(resp, importObject)
    return w
}