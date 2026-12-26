import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";
import { runInThisContext } from "node:vm";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("..", import.meta.url));
const cache = new Map();
const require = createRequire(import.meta.url);

// Transpile only the source modules involved in these tests, using the existing
// TypeScript dependency. This avoids requiring Next's platform-specific SWC binary.
function loadSource(relative) {
  const source = resolve(root, relative);
  const path = [source, source + ".ts", source + ".tsx"].find((p) => existsSync(p) && /\.tsx?$/.test(p));
  if (!path) throw new Error(`Unable to resolve ${relative}`);
  if (cache.has(path)) return cache.get(path).exports;
  const module = { exports: {} };
  cache.set(path, module);
  const transpiled = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const nestedRequire = (specifier) => {
    if (specifier.startsWith("@/")) return loadSource(specifier.slice(2));
    if (specifier.startsWith(".")) return loadSource(resolve(dirname(path), specifier));
    return require(specifier);
  };
  runInThisContext(`(function(require,module,exports){${transpiled}\n})`, { filename: path })(nestedRequire, module, module.exports);
  return module.exports;
}

const { getNowStatus, createNowStatus } = loadSource("lib/api/now");
const { getHobbiesOverview, getHobbyPracticePlan } = loadSource("lib/api/hobbies");
const originalFetch = globalThis.fetch;
const respond = (body, status = 200) => {
  globalThis.fetch = async () => new Response(body, { status });
};
const record = { _id:"now-1", activity:"Working on HSAKAA", activityType:"coding", tags:["build"] };
try {
  for (const [body, code] of [[null,200],["  ",200],[null,204],[null,404],["null",200],['{"data":null}',200]]) {
    respond(body, code);
    assert.equal(await getNowStatus(), null, `empty status ${code} ${body}`);
  }
  for (const payload of [record,{data:record}]) {
    respond(JSON.stringify(payload));
    assert.deepEqual(await getNowStatus(), record);
    assert.deepEqual(await createNowStatus({ activityType:"coding",activity:"Working" }), record);
  }
  respond('{"_id":"legacy","activity":"Rest","activityType":"resting","tags":null}');
  assert.deepEqual((await getNowStatus()).tags, []);
  respond("<html>bad gateway</html>");
  await assert.rejects(getNowStatus, /invalid JSON/);
  respond("{}");
  await assert.rejects(getNowStatus, /incomplete status/);
  respond('{"message":"Backend unavailable"}',503);
  await assert.rejects(getNowStatus, /Backend unavailable/);
  respond(null,502);
  await assert.rejects(getNowStatus, /HTTP 502/);
  respond(null,201);
  await assert.rejects(() => createNowStatus({activityType:"coding",activity:"Test"}), /Refresh the page before retrying/);
  respond(null);
  await assert.rejects(getHobbiesOverview, /empty or invalid JSON/);
  respond("{}");
  await assert.rejects(getHobbiesOverview, /overview is incomplete/);
  respond("{}");
  await assert.rejects(getHobbyPracticePlan, /plan is incomplete/);
  respond(JSON.stringify({active:[],backlog:[],season:{},learningLoad:{},nextHobby:{}}));
  assert.deepEqual((await getHobbiesOverview()).active, []);
} finally {
  globalThis.fetch = originalFetch;
}

const { CoachingPanel } = loadSource("components/admin/hobbies/HobbiesManager");
const panel = (latestReview) => renderToStaticMarkup(React.createElement(CoachingPanel, {
  hobby:{latestReview}, pending:false, onGenerate:()=>{},
}));
assert.match(panel(null), /No review yet/);
const legacy = panel({period:"weekly",summary:"Saved review with no metrics",evidenceComparison:{}});
assert.match(legacy, /Saved review with no metrics/);
assert.match(legacy, /Some verified metrics are unavailable/);
assert.doesNotMatch(legacy, /undefinedm|NaN/);
const partial = panel({period:"weekly",summary:"Partial",metrics:{practiceMinutes:0,sessions:0},wins:null,stuckPoints:null,nextPlan:null,resourceSearchTerms:null});
assert.match(partial, />0m</);
assert.match(partial, /Some verified metrics are unavailable/);
const full = panel({
  period:"weekly",summary:"Three sessions",metrics:{practiceMinutes:75,sessions:3,minutesAdherence:50,sessionAdherence:60},
  wins:["Practiced consistently"],stuckPoints:[],nextPlan:[{focus:"Practice slow transitions",minutes:30}],resourceSearchTerms:["Chord practice"],curriculumRecommendation:"hold",
});
assert.match(full, />75m</);
assert.match(full, /50% of time target/);
assert.match(full, /60% of session target/);
assert.match(full, /Practice slow transitions/);
assert.doesNotMatch(full, /Some verified metrics are unavailable/);
console.log("Hobbies & Now API and server-render regression tests passed.");

// Exercise the async page component itself with independent backend outcomes.
// Inspect its returned tree without invoking the Next router/client hooks.
const { default: AdminNowPage } = loadSource("app/admin/(dashboard)/now/page");
const { NowForm } = loadSource("components/admin/now/NowForm");
const { HobbyNowCard } = loadSource("components/admin/hobbies/HobbyNowCard");
const { default: HobbiesPage } = loadSource("app/admin/(dashboard)/hobbies/page");
const { HobbiesManager } = loadSource("components/admin/hobbies/HobbiesManager");
function findElement(tree, type) {
  if (!tree) return undefined;
  if (Array.isArray(tree)) {
    for (const child of tree) {
      const match = findElement(child, type);
      if (match) return match;
    }
    return undefined;
  }
  if (!React.isValidElement(tree)) return undefined;
  if (tree.type === type) return tree;
  return findElement(tree.props.children, type);
}
const overview = {active:[],backlog:[],season:{},learningLoad:{},nextHobby:{},doNext:null};
try {
  globalThis.fetch = async (url) => String(url).includes("/now/current")
    ? new Response(null,{status:200})
    : new Response("Service unavailable",{status:503});
  let page = await AdminNowPage();
  assert.equal(findElement(page,NowForm)?.props.status,null);
  assert.equal(findElement(page,HobbyNowCard),undefined);
  globalThis.fetch = async (url) => String(url).includes("/now/current")
    ? new Response("Invalid response",{status:502})
    : new Response(JSON.stringify(overview));
  page = await AdminNowPage();
  assert.equal(findElement(page,NowForm),undefined);
  assert.deepEqual(findElement(page,HobbyNowCard)?.props.overview,overview);
  globalThis.fetch = async (url) => {
    const path = String(url);
    if (path.includes("/hobbies/overview")) return new Response(JSON.stringify(overview));
    if (path.includes("/hobbies/practice-plan")) return new Response(JSON.stringify({slots:[]}));
    return new Response("Library unavailable",{status:503});
  };
  page = await HobbiesPage();
  assert.deepEqual(findElement(page,HobbiesManager)?.props.libraryItems,[]);
  assert.deepEqual(findElement(page,HobbiesManager)?.props.initialOverview,overview);
} finally {
  globalThis.fetch = originalFetch;
}
console.log("Independent Now/Hobbies and optional Library page loading passed.");
