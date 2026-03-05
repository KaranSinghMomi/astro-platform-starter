import type { APIRoute } from 'astro';
import { getStore } from '@netlify/blobs';

export const prerender = false;

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

export const POST: APIRoute = async ({ request }) => {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
        return new Response(JSON.stringify({ error: 'No file provided' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
        return new Response(
            JSON.stringify({ error: 'Invalid file type. Allowed: JPEG, PNG, GIF, WebP, SVG' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }

    if (file.size > MAX_SIZE) {
        return new Response(JSON.stringify({ error: 'File too large. Maximum size is 10MB' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `${timestamp}-${safeName}`;

    const imageStore = getStore('images');
    const buffer = await file.arrayBuffer();
    await imageStore.set(key, new Uint8Array(buffer), {
        metadata: { contentType: file.type, originalName: file.name }
    });

    const origin = new URL(request.url).origin;
    const publicUrl = `${origin}/api/image?key=${encodeURIComponent(key)}`;

    return new Response(
        JSON.stringify({
            key,
            url: publicUrl
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
};

export const GET: APIRoute = async ({ request }) => {
    try {
        const origin = new URL(request.url).origin;
        const imageStore = getStore({ name: 'images', consistency: 'strong' });
        const data = await imageStore.list();
        const images = await Promise.all(
            data.blobs.map(async ({ key }) => {
                const meta = await imageStore.getMetadata(key);
                return {
                    key,
                    url: `${origin}/api/image?key=${encodeURIComponent(key)}`,
                    contentType: meta?.metadata?.contentType || 'image/jpeg',
                    originalName: meta?.metadata?.originalName || key
                };
            })
        );
        return new Response(JSON.stringify({ images }), {
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (e) {
        console.error(e);
        return new Response(JSON.stringify({ images: [], error: 'Failed listing images' }), {
            headers: { 'Content-Type': 'application/json' }
        });
    }
};
