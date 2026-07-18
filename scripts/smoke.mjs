// Smoke test: boot PortfolioPulse MCP over stdio and exercise the protocol.
// Sends initialize -> initialized -> tools/list -> resources/list -> prompts/list,
// then calls portfolio_summary + risk_check + relevant_news end to end.
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const SERVER = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['nitrostack-cli', 'start'],
    { cwd: process.cwd(), stdio: ['pipe', 'pipe', 'inherit'], shell: true },
);

let buf = '';
const pending = new Map();
let nextId = 1;

function send(method, params) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        const msg = JSON.stringify({ jsonrpc: '2.0', id, method, params });
        SERVER.stdin.write(msg + '\n');
        setTimeout(() => {
            if (pending.has(id)) {
                pending.delete(id);
                reject(new Error(`Timeout waiting for ${method} response`));
            }
        }, 15000).unref();
    });
}

SERVER.stdout.on('data', (chunk) => {
    buf += chunk.toString();
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        let msg;
        try { msg = JSON.parse(line); } catch { continue; }
        if (msg.id != null && pending.has(msg.id)) {
            const { resolve, reject } = pending.get(msg.id);
            pending.delete(msg.id);
            msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
        }
    }
});

function names(list, key) {
    return list.map((x) => x[key]);
}

try {
    await sleep(2500); // let the server boot

    await send('initialize', {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'smoke-test', version: '0.0.0' },
    });
    SERVER.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    await sleep(500);

    const tools = await send('tools/list', {});
    console.log('\n✅ TOOLS (' + tools.tools.length + '):', names(tools.tools, 'name').join(', '));

    const resources = await send('resources/list', {});
    console.log('✅ RESOURCES (' + resources.resources.length + '):', names(resources.resources, 'name').join(' | '));

    const prompts = await send('prompts/list', {});
    console.log('✅ PROMPTS (' + prompts.prompts.length + '):', names(prompts.prompts, 'name').join(', '));

    // Tool call: portfolio_summary
    const summary = await send('tools/call', { name: 'portfolio_summary', arguments: { profile: 'moderate' } });
    const summaryText = summary.content.find((c) => c.type === 'text')?.text ?? '';
    const summaryJson = JSON.parse(summaryText);
    console.log('\n▶ portfolio_summary(moderate):');
    console.log('  total_value ₹' + summaryJson.total_value + ', P/L ' + summaryJson.pl_percent + '%, alerts: ' + JSON.stringify(summaryJson.alerts));

    // Tool call: risk_check
    const risk = await send('tools/call', { name: 'risk_check', arguments: { profile: 'aggressive' } });
    const riskJson = JSON.parse(risk.content.find((c) => c.type === 'text')?.text ?? '{}');
    console.log('\n▶ risk_check(aggressive):');
    console.log('  score ' + riskJson.score + '/100 (' + riskJson.risk_level + '), ' + riskJson.risk_flags.length + ' flag(s)');

    // Tool call: relevant_news
    const news = await send('tools/call', { name: 'relevant_news', arguments: { profile: 'moderate' } });
    const newsJson = JSON.parse(news.content.find((c) => c.type === 'text')?.text ?? '{}');
    console.log('\n▶ relevant_news(moderate): returned ' + newsJson.total_returned + ' article(s)');
    console.log('  top: ' + newsJson.articles[0]?.title + ' [' + newsJson.articles[0]?.relevance + ']');

    console.log('\n🎉 All MCP primitives live and tools callable end-to-end.');
} catch (e) {
    console.error('\n❌ SMOKE TEST FAILED:', e.message);
    process.exitCode = 1;
} finally {
    SERVER.kill();
    process.exit(process.exitCode ?? 0);
}
