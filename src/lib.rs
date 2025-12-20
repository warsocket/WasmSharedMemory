// Warning; DO NOT USE THE HEAP IN CODE THAT RUNS MULTI WORKER, IT just oeverwroites each other!

const X:usize = 1920;
const Y:usize = 1080;

const RATIO:f32 =  (X as f32) / (Y as f32);

const THREADS:usize = 32; //32 is max without rearranging wasm memory again (zstack-size, global-base etc)

const DIB_SIZE:usize = X*Y*4;
// static mut DIB:[u8;DIB_SIZE] = [0;DIB_SIZE];


// #[unsafe(no_mangle)]
// #[allow(static_mut_refs)]
// extern "C" fn dib_ptr() -> *const u8{
//     unsafe{
//         DIB.as_ptr()
//     }
// }

static mut DIB_REF:Option<&mut [u8]> = None;

#[unsafe(no_mangle)]
#[allow(static_mut_refs)]
extern "C" fn allocate() ->  *const u8{
    unsafe{
        // DIB_REF = Some(&mut Vec::with_capacity(DIB_SIZE));

        //THis creates an UNINITIALISED slice!
        DIB_REF = Some(Box::leak(vec![0u8; DIB_SIZE].into_boxed_slice()));
        DIB_REF.as_mut().unwrap().as_mut_ptr()
    }
    
}


unsafe extern "C" {
    fn console_log(ptr: *const u8, len: usize);
    fn console_log_warning(ptr: *const u8, len: usize);
    fn console_log_error(ptr: *const u8, len: usize);
    fn unsafe_random() -> f32;
}


fn log(str:&str){
    unsafe{
        console_log(str.as_ptr(), str.len());
    }
}

fn get_thread_range(thread_id: usize, total_rows: usize, num_threads: usize) -> (usize, usize) {
    // If we have more threads than work, threads with ID >= work do nothing
    if thread_id >= total_rows {
        return (0, 0); 
    }

    let chunk_size = total_rows / num_threads;
    let remainder = total_rows % num_threads;

    // Threads with ID < remainder take an extra row to handle the division "leftover"
    let start = if thread_id < remainder {
        thread_id * (chunk_size + 1)
    } else {
        thread_id * chunk_size + remainder
    };

    let stop = if thread_id < remainder {
        start + chunk_size + 1
    } else {
        start + chunk_size
    };

    // Final safety check: never exceed the total height
    let final_stop = if stop > total_rows { total_rows } else { stop };

    (start, final_stop)
}

#[inline(always)]
fn transform(x:usize, y:usize) -> (f32,f32){
    (
        ((x as f32 + 0.5) - (X as f32/2.0)) / (X as f32/2.0) * RATIO,
        ((y as f32 + 0.5) - (Y as f32/2.0)) / (Y as f32/2.0),
    )
}


#[inline(always)]
fn c(v:f32) -> u8{
    ((v as f32) * 256.0).clamp(0.0,255.0) as u8
}



#[inline(always)]
fn pixel(x:f32, y:f32, round:usize) -> [f32;4]{
    let cyclical:f32 = (round as f32 / 255.0) % 1.0;

    // let x = (x+cyclical) %1.0;

    [
        1.0-( ((x*x+y*y)*3.0 - cyclical + 1.0) % 1.0) ,
        ((x*x+y*y)*2.0 - cyclical + 1.0) % 1.0,
        1.0-( ((x*x+y*y) - cyclical + 1.0) % 1.0) ,
        1.0
    ]
}




#[unsafe(no_mangle)]
#[allow(static_mut_refs)]
extern "C" fn step(threadId:usize, round:usize) -> (){

    let dib = unsafe{
        DIB_REF.as_mut().unwrap()
    };

    let (start,stop) = get_thread_range(threadId, Y, THREADS);
    // let (start,stop) = (0,Y);

    unsafe{

        for y in start..stop{
            for x in 0..X{
                let offset = (y*X+x) <<2;
                let (x_normal, y_normal) = transform(x,y);
                let p = pixel(x_normal,y_normal,round);

                dib[offset] = c(p[0]);
                dib[offset+1] = c(p[1]);
                dib[offset+2] = c(p[2]);
                dib[offset+3] = c(p[3]);

            }
        }

    }
}