import { setupWasm } from "./SetupWasm.mjs";

let threadId
let wasm
let memory

function mainMessage(m){
    wasm.instance.exports.step(threadId, m.data.round)
    self.postMessage({})
}


async function initMessage(m){

    self.removeEventListener("message", initMessage)
    threadId = m.data.threadId
    memory = m.data.memory
    wasm = await setupWasm(memory)

    wasm.instance.exports.__stack_pointer.value = m.data.stack

    console.log(`Thread ${threadId} moving stack to:`, wasm.instance.exports.__stack_pointer.value)

    self.addEventListener("message", mainMessage)
    self.postMessage({event: "initDone", threadId:threadId})
}

self.addEventListener("message", initMessage)