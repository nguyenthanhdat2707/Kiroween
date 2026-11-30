#!/usr/bin/env python3
"""Patch vosk-browser 0.0.8 so it runs under the app CSP (script-src 'self' 'wasm-unsafe-eval', no 'unsafe-eval').

The worker is embedded as base64 in dist/vosk.js. Its only dynamic-code site is Emscripten embind's
createNamedFunction, which uses `new Function` just to give a wrapper a readable name. We replace it with a plain
closure (same behaviour, anonymous name). Idempotent; fails loudly if the expected source is not found.
Usage: patch-vosk.py <path/to/vosk.js>
"""
import base64
import re
import sys

ORIGINAL = (
    'function createNamedFunction(name,body){name=makeLegalFunctionName(name);return new Function("body",'
    '"return function "+name+"() {\\n"+\'    "use strict";\'+"    return body.apply(this, arguments);\\n"+"};\\n")(body)}'
)
PATCHED = (
    'function createNamedFunction(name,body){return function(){"use strict";return body.apply(this,arguments)}}'
)

# Embind's craftInvokerFunction builds each C++ binding wrapper with `new_(Function, ...)`. Replaced by the closure
# equivalent (the logic of Emscripten's DYNAMIC_EXECUTION=0 path): same wire conversions, call, destructors, return.
INVOKER_START = 'function craftInvokerFunction(humanName,argTypes,classType,cppInvokerFunc,cppTargetFunc){'
INVOKER_END = 'var invokerFunction=new_(Function,args1).apply(null,args2);return invokerFunction}'
INVOKER_PATCHED = (
    INVOKER_START
    + 'var argCount=argTypes.length;if(argCount<2){throwBindingError("argTypes array size mismatch! Must at least get '
    'return value and \'this\' types!");}var isClassMethodFunc=argTypes[1]!==null&&classType!==null;'
    'var needsDestructorStack=false;for(var i=1;i<argTypes.length;++i){if(argTypes[i]!==null&&'
    'argTypes[i].destructorFunction===undefined){needsDestructorStack=true;break}}'
    'var returns=argTypes[0].name!=="void";var expectedArgs=argCount-2;'
    'return function(){if(arguments.length!==expectedArgs){throwBindingError("function "+humanName+" called with "'
    '+arguments.length+" arguments, expected "+expectedArgs+" args!");}'
    'var destructors=needsDestructorStack?[]:null;var invokerArgs=[cppTargetFunc];var thisWired;'
    'if(isClassMethodFunc){thisWired=argTypes[1].toWireType(destructors,this);invokerArgs.push(thisWired);}'
    'var wired=[];for(var i=0;i<expectedArgs;++i){wired[i]=argTypes[i+2].toWireType(destructors,arguments[i]);'
    'invokerArgs.push(wired[i]);}var rv=cppInvokerFunc.apply(null,invokerArgs);'
    'if(needsDestructorStack){runDestructors(destructors);}else{for(var i=isClassMethodFunc?1:2;i<argTypes.length;++i)'
    '{var param=i===1?thisWired:wired[i-2];if(argTypes[i].destructorFunction!==null){argTypes[i].destructorFunction(param);}}}'
    'if(returns){return argTypes[0].fromWireType(rv);}}}'
)

# Embind's emval method caller (third and last dynamic-code site), same treatment.
CALLER_START = 'function __emval_get_method_caller(argCount,argTypes){'
CALLER_END = 'var invokerFunction=new_(Function,params).apply(null,args);return __emval_addMethodCaller(invokerFunction)}'
CALLER_PATCHED = (
    CALLER_START
    + 'var types=__emval_lookupTypes(argCount,argTypes);var retType=types[0];'
    'var invokerFunction=function(handle,name,destructors,args){var a=[];var offset=0;'
    'for(var i=0;i<argCount-1;++i){a[i]=types[1+i].readValueFromPointer(args+offset);'
    'offset+=types[i+1]["argPackAdvance"];}var rv=handle[name].apply(handle,a);'
    'for(var i=0;i<argCount-1;++i){if(types[i+1]["deleteObject"]){types[i+1].deleteObject(a[i]);}}'
    'if(!retType.isVoid){return retType.toWireType(destructors,rv);}};'
    'return __emval_addMethodCaller(invokerFunction)}'
)


def splice(text, start_marker, end_marker, replacement, label):
    start = text.find(start_marker)
    end = text.find(end_marker, start)
    if start < 0 or end < 0 or text.count(start_marker) != 1:
        sys.exit(f'patch-vosk: {label} source not found exactly once')
    return text[:start] + replacement + text[end + len(end_marker):]


path = sys.argv[1]
src = open(path, encoding='utf-8').read()
m = re.search(r"createBase64WorkerFactory\('([A-Za-z0-9+/=]+)'", src)
if not m:
    sys.exit('patch-vosk: embedded worker not found')
worker = base64.b64decode(m.group(1)).decode('utf-8')
if INVOKER_PATCHED in worker and CALLER_PATCHED in worker and ORIGINAL not in worker:
    print('patch-vosk: already patched')
    sys.exit(0)
if worker.count(ORIGINAL) == 1:
    worker = worker.replace(ORIGINAL, PATCHED)
elif PATCHED not in worker:
    sys.exit('patch-vosk: createNamedFunction source not found exactly once')
worker = splice(worker, INVOKER_START, INVOKER_END, INVOKER_PATCHED, 'craftInvokerFunction')
worker = splice(worker, CALLER_START, CALLER_END, CALLER_PATCHED, '__emval_get_method_caller')
if 'new Function' in worker or 'eval(' in worker or 'new_(Function' in worker:
    sys.exit('patch-vosk: dynamic code still present after patch')
encoded = base64.b64encode(worker.encode('utf-8')).decode('ascii')
src = src[:m.start(1)] + encoded + src[m.end(1):]
open(path, 'w', encoding='utf-8').write(src)
print('patch-vosk: patched createNamedFunction, craftInvokerFunction, __emval_get_method_caller (no dynamic code)')
