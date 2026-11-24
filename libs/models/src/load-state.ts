export type LoadState<T> = {status:'idle'|'loading'} | {status:'success';data:T} | {status:'empty'} | {status:'error';message:string};
