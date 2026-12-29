export interface Options { id?: string; own?: string; format?: 'auto'|'json'|'jsonl'|'text' }
export interface Finding {guidance:{why:string;change:string;verify:string}; event:number; name:string; fix:string; path:string; kind:string; encoding:string; destination:string}
export interface Report { nextSteps:string[]; events:number; flagged:number; findings:Finding[] }
export function checkPrivacy(input:unknown, options?:Options):Report;
export function assertPrivate(input:unknown, options?:Options):Report;
export function parseInput(raw:string, format?:Options['format']):{data:unknown;type:'JSON'|'HAR'|'JSONL'|'Text log'};
export function markers(id:string):{given_name:string;email_address:string;bank_account_number:string;memo:string};
export function reducedCopy(input:Record<string,unknown>|Record<string,unknown>[],options?:Options):{data:Record<string,string>[];renamed:number;dropped:number;report:Report};
export function sarif(report:Report):{version:string;runs:unknown[]};
