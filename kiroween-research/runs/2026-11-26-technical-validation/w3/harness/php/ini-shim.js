// harness shim: expose CommonJS ini@4.1.2 as ESM (own code)
const src = await (await fetch('/pkgs/ini-4.1.2/lib/ini.js')).text();
const m = { exports: {} }; new Function('module', 'exports', 'require', src)(m, m.exports, () => { throw new Error('no require'); });
export const parse = m.exports.parse, stringify = m.exports.stringify, decode = m.exports.decode, encode = m.exports.encode;
export default m.exports;
