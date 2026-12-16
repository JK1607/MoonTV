import { NextRequest } from 'next/server';

export const runtime = 'edge';

/**
 * 内置图片代理：/api/image-proxy?url=<图片地址>
 * 片源图床常拦截外站 Referer 或在部分网络下无法直连，经由本站转发可避免封面空白。
 * 受 middleware 登录校验保护，只转发图片内容。
 */
export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get('url');
  if (!target) {
    return new Response('Missing url', { status: 400 });
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(target);
  } catch {
    return new Response('Invalid url', { status: 400 });
  }
  if (targetUrl.protocol !== 'http:' && targetUrl.protocol !== 'https:') {
    return new Response('Invalid protocol', { status: 400 });
  }

  const headers: Record<string, string> = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
    Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
  };
  const isDouban = targetUrl.hostname.endsWith('doubanio.com');
  // 豆瓣图片无 Referer 返回 418，外站 Referer 返回 403，需带豆瓣自身 Referer
  if (isDouban) {
    headers.Referer = 'https://movie.douban.com/';
  }

  // 豆瓣偶发拒绝，失败时换 img1/img2/img3/img9 镜像重试
  const candidates = [targetUrl.toString()];
  if (isDouban && /^img\d+\.doubanio\.com$/.test(targetUrl.hostname)) {
    for (const n of ['img1', 'img2', 'img3', 'img9']) {
      const alt = new URL(targetUrl.toString());
      alt.hostname = `${n}.doubanio.com`;
      if (!candidates.includes(alt.toString())) candidates.push(alt.toString());
    }
  } else {
    candidates.push(targetUrl.toString()); // 非豆瓣重试一次
  }

  try {
    let upstream: Response | null = null;
    for (const candidate of candidates) {
      try {
        const res = await fetch(candidate, { headers });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.startsWith('image/')) {
          upstream = res;
          break;
        }
      } catch {
        // 继续尝试下一个
      }
    }
    if (!upstream) {
      return new Response('Upstream error', { status: 502 });
    }

    const contentType = upstream.headers.get('content-type') || 'image/jpeg';

    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=604800, s-maxage=604800',
      },
    });
  } catch {
    return new Response('Fetch failed', { status: 502 });
  }
}
