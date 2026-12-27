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

    if (body.action === 'redeem') {
        const id = String(body.code || '').trim().toUpperCase();
        const code = /^PP\d{15}$/.test(id) ? await codes.get(id, { type: 'json' }) : null;
        if (!valid(code)) return reply({ error: 'This code is not active.' }, 403);
        return reply({ expires: code.expires, bots: await all(bots) });
    }

    const secret = process.env.ADMIN_PASSWORD || '';
    if (secret.length < 12 || !timingSafeEqual(hash(body.password), hash(secret))) {
        await new Promise(r => setTimeout(r, 2000));
        return reply({ error: 'Wrong admin password (set ADMIN_PASSWORD, 12+ characters).' }, 401);
    }

    if (body.action === 'create') {
        let id = 'PP';
        for (let i = 0; i < 15; i++) id += randomInt(10);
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
    if (body.action === 'addbot') {
        if (!body.name || !String(body.xml).includes('<xml')) return reply({ error: 'Name and XML needed' }, 400);
        await bots.setJSON(randomUUID(), { name: body.name, note: String(body.note || ''), xml: body.xml });
    }
    if (body.action === 'delbot') await bots.delete(body.id);

    return reply({ codes: await all(codes), bots: (await all(bots)).map(({ id, name }) => ({ id, name })) });
};
