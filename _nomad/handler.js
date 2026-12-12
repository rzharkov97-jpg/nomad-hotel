// Bundled with the unmodified landing page's inline photos by build.mjs.
const site = 'nomad-site-preview.r-zharkov.workers.dev';
const app = 'https://nomad-app-preview.r-zharkov.workers.dev';
export default {
  fetch(request) {
    const {hostname,pathname} = new URL(request.url);
    const headers = {
      'Cache-Control':'no-store', 'X-Robots-Tag':'noindex, nofollow',
      'Referrer-Policy':'no-referrer', 'X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
    };
    const reply = (status,body='',extra={}) => new Response(request.method==='HEAD'?null:body,
      {status,headers:{...headers,...extra}});
    if (![site,'localhost','127.0.0.1'].includes(hostname)) return reply(403);
    if (!['GET','HEAD'].includes(request.method)) return reply(405,'',{Allow:'GET, HEAD'});
    if (pathname==='/' || pathname==='/index.html')
      return reply(200,html,{'Content-Type':'text/html; charset=utf-8'});
    // Only the two stage-1 destinations. Never forward parameters or arbitrary URLs.
    if (pathname==='/app' || pathname==='/app/') return reply(302,'',{Location:app+'/app/'});
    if (pathname==='/api/health') return reply(302,'',{Location:app+'/api/health'});
    return reply(404);
  }
};
