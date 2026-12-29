import { randomInt, randomUUID, timingSafeEqual, createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';

export const config = { path: '/api/pp' };

const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const hash = text => createHash('sha256').update(String(text)).digest();
const all = async store => {
    const { blobs } = await store.list();
    return Promise.all(blobs.map(async b => ({ id: b.key, ...(await store.get(b.key, { type: 'json' })) })));
};
const valid = c => c && c.active && (!c.expires || c.expires > Date.now());

export default async req => {
    if (req.method !== 'POST') return reply({ error: 'POST only' }, 405);
    const body = await req.json().catch(() => ({}));
    const codes = getStore({ name: 'pp-codes', consistency: 'strong' });
    const bots = getStore({ name: 'pp-bots', consistency: 'strong' });

    const tierOf = b => b.tier || 'Premium';
    const site = getStore({ name: 'pp-site', consistency: 'strong' });
    if (body.action === 'site') return reply({ site: (await site.get('settings', { type: 'json' })) || {} });
    if (body.action === 'bots') {
        const every = await all(bots);
        // Premium bots are listed without their XML; only a valid code returns the XML.
        const locked = every
            .filter(b => tierOf(b) === 'Premium')
            .map(({ id, name, note, category, method }) => ({ id, name, note, category, method, tier: 'Premium', locked: true }));
        return reply({ bots: every.filter(b => tierOf(b) !== 'Premium'), locked });
    }

    if (body.action === 'redeem') {
        const id = String(body.code || '').trim().toUpperCase();
        const code = /^(PPP\d{10}|PP\d{15})$/.test(id) ? await codes.get(id, { type: 'json' }) : null;
        if (!valid(code)) return reply({ error: 'This code is not active.' }, 403);
        return reply({ expires: code.expires, bots: (await all(bots)).filter(b => tierOf(b) === 'Premium') });
    }

    const secret = process.env.ADMIN_PASSWORD || '';
    if (secret.length < 12 || !timingSafeEqual(hash(body.password), hash(secret))) {
        await new Promise(r => setTimeout(r, 2000));
        return reply({ error: 'Wrong admin password (set ADMIN_PASSWORD, 12+ characters).' }, 401);
    }

    if (body.action === 'create') {
        let id;
        do {
            id = 'PPP';
            for (let i = 0; i < 10; i++) id += randomInt(10);
        } while (await codes.get(id));
        const days = Number(body.days) || 0;
        await codes.setJSON(id, {
            active: true,
            note: String(body.note || ''),
            expires: days > 0 ? Date.now() + days * 86400000 : null,
        });
    }
    if (body.action === 'toggle' || body.action === 'extend') {
        const code = await codes.get(body.id, { type: 'json' });
        if (!code) return reply({ error: 'Code not found' }, 404);
        if (body.action === 'toggle') code.active = !code.active;
        else code.expires = Number(body.days) > 0 ? Date.now() + Number(body.days) * 86400000 : null;
        await codes.setJSON(body.id, code);
    }
    if (body.action === 'setsite')
        await site.setJSON('settings', {
            theme: /^[a-z]{1,20}$/.test(body.theme) ? body.theme : '',
            notice: String(body.notice || '').slice(0, 300),
            name: String(body.name || '').trim().slice(0, 40),
            logo: /^(https:\/\/|\/)[^\s"'<>]+$/.test(body.logo) ? body.logo : '',
            accent: /^#[0-9a-f]{6}$/i.test(body.accent) ? body.accent : '',
            hidden: (Array.isArray(body.hidden) ? body.hidden : []).filter(id => /^id-[a-z-]+$/.test(id)),
        });
    if (body.action === 'delcode') await codes.delete(String(body.id));
    if (body.action === 'addbot') {
        if (!body.name || !String(body.xml).includes('<xml')) return reply({ error: 'Name and XML needed' }, 400);
        await bots.setJSON(randomUUID(), { name: body.name,
            note: String(body.note || ''),
            xml: body.xml,
            tier: String(body.tier || 'Premium'),
            category: String(body.category || 'Mixed'),
            method: String(body.method || '') });
    }
    if (body.action === 'delbot') await bots.delete(body.id);

    return reply({ codes: await all(codes), bots: (await all(bots)).map(({ id, name, tier, category, method }) => ({ id, name, tier, category, method })) });
};
