// Whyline spike — build-time Babel instrumentation.
// Usage: node tracer/instrument.mjs app/app.js build/
// Emits build/app.js (same line numbers via retainLines) and build/whyline-meta.js.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import * as babel from '@babel/core';

const [, , srcPath, outDir] = process.argv;
const file = basename(srcPath);
const code = readFileSync(srcPath, 'utf8');
const lines = code.split('\n');
const meta = { file, fns: {}, branches: {}, writes: {}, catches: {} };
let nextId = 1;

const srcOf = (node) => code.slice(node.start, node.end);

function exitsImmediately(stmt) {
  if (!stmt) return false;
  if (stmt.type === 'ReturnStatement' || stmt.type === 'ThrowStatement') return true;
  if (stmt.type === 'BlockStatement' && stmt.body.length > 0) {
    const first = stmt.body[0];
    return first.type === 'ReturnStatement' || first.type === 'ThrowStatement';
  }
  return false;
}

function plugin({ types: t }) {
  const wl = (name, args) => t.callExpression(t.memberExpression(t.identifier('__wl'), t.identifier(name)), args);

  return {
    visitor: {
      Function(path) {
        const node = path.node;
        if (node._wl) return;
        node._wl = true;
        const id = nextId++;
        // closure captures: identifiers referenced inside whose binding lives in an
        // enclosing *function* scope (not module/program scope, not this function).
        const captures = [];
        const seen = new Set();
        path.traverse({
          Identifier(ip) {
            if (!ip.isReferencedIdentifier()) return;
            const binding = ip.scope.getBinding(ip.node.name);
            if (!binding || seen.has(ip.node.name)) return;
            const fnScope = binding.scope.getFunctionParent();
            if (!fnScope || binding.scope.block === node) return;
            // binding must be outside this function
            let s = ip.scope;
            let inside = false;
            while (s) { if (s === binding.scope) { inside = true; break; } if (s.block === node) break; s = s.parent; }
            if (inside) return;
            if (binding.kind === 'param' || binding.kind === 'const' || binding.kind === 'let' || binding.kind === 'var') {
              seen.add(ip.node.name);
              captures.push({ name: ip.node.name, line: binding.identifier.loc.start.line, kind: binding.kind, src: lines[binding.identifier.loc.start.line - 1].trim() });
            }
          },
        });
        meta.fns[id] = {
          name: node.id ? node.id.name : (path.parentPath.isVariableDeclarator() ? path.parentPath.node.id.name : null),
          line: node.loc.start.line,
          endLine: node.loc.end.line,
          async: !!node.async,
          captures,
        };
        const enter = t.expressionStatement(wl('enter', [t.numericLiteral(id)]));
        if (t.isBlockStatement(node.body)) {
          node.body.body.unshift(enter);
        } else {
          const ret = t.returnStatement(node.body);
          ret.loc = node.body.loc;
          node.body = t.blockStatement([enter, ret]);
        }
      },
      IfStatement(path) {
        const node = path.node;
        if (node._wl) return;
        node._wl = true;
        const id = nextId++;
        const leaves = [];
        const testPath = path.get('test');
        const wrapLeaf = (p) => {
          const i = leaves.length;
          leaves.push(srcOf(p.node));
          p.replaceWith(wl('v', [t.numericLiteral(id), t.numericLiteral(i), p.node]));
          p.skip();
        };
        if (testPath.isIdentifier() || testPath.isMemberExpression()) {
          // single leaf: the br() call records its value
        } else {
          testPath.traverse({
            'Identifier|MemberExpression|CallExpression'(p) {
              if (p.isIdentifier() && !p.isReferencedIdentifier()) return;
              if (p.parentPath.isMemberExpression() || p.parentPath.isCallExpression({ callee: p.node })) return;
              wrapLeaf(p);
            },
          });
        }
        meta.branches[id] = {
          line: node.loc.start.line,
          src: srcOf(node.test),
          exits: exitsImmediately(node.consequent),
          leaves,
        };
        node.test = wl('br', [t.numericLiteral(id), node.test]);
      },
      CatchClause(path) {
        const node = path.node;
        const id = nextId++;
        const rethrows = node.body.body.some((s) => s.type === 'ThrowStatement');
        meta.catches[id] = { line: node.loc.start.line, rethrows };
        if (!node.param) node.param = t.identifier('__wlErr' + id);
        node.body.body.unshift(t.expressionStatement(wl('caught', [t.numericLiteral(id), t.identifier(node.param.name)])));
      },
      AssignmentExpression(path) {
        const node = path.node;
        if (node.operator !== '=' || !t.isMemberExpression(node.left)) return;
        const id = nextId++;
        meta.writes[id] = { line: node.loc.start.line, src: srcOf(node) };
        const key = node.left.computed ? node.left.property : t.stringLiteral(node.left.property.name);
        path.replaceWith(wl('w', [t.numericLiteral(id), node.left.object, key, node.right]));
      },
    },
  };
}

const out = babel.transformSync(code, {
  filename: file,
  plugins: [plugin],
  retainLines: true,
  compact: false,
  sourceType: 'script',
  configFile: false,
  babelrc: false,
});
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, file), out.code);
writeFileSync(join(outDir, 'whyline-meta.js'), 'window.__wl_meta = ' + JSON.stringify(meta, null, 1) + ';\n');
console.log(`instrumented ${file}: ${Object.keys(meta.fns).length} fns, ${Object.keys(meta.branches).length} branches, ${Object.keys(meta.writes).length} writes, ${Object.keys(meta.catches).length} catches`);
